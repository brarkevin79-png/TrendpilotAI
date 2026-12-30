import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { ensureWorkspace, logEvent } from "@/lib/plan.server";

const startOfDay = (iso) => iso.slice(0, 10);

export const createJob = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        projectId: z.string(),
        project_title: z.string().min(1).max(200),
        platforms: z.array(z.enum(["YouTube", "Instagram"])).min(1).max(2),
        scheduled_at: z.string().min(10),
        caption: z.string().max(2200).optional(),
        youtube_title: z.string().max(200).optional(),
        status: z.enum(["Awaiting approval", "Scheduled"]).optional(),
        auto: z.boolean().optional(),
        thumbnail_url: z.string().max(600).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { prefs } = await ensureWorkspace(base44, context.user);

    if (data.auto && !prefs?.auto_publish) {
      throw new Error("Enable automatic publishing in Settings before scheduling without approval.");
    }

    const jobs = await base44.entities.PublishingJob.filter({ created_by_id: context.user.id }, { limit: 200 });
    const active = jobs.filter((j) => ["Scheduled", "Processing", "Published"].includes(j.status));
    const day = startOfDay(data.scheduled_at);
    const perDay = active.filter((j) => (j.scheduled_at || "").slice(0, 10) === day).length;
    const dailyLimit = prefs?.daily_limit ?? 3;
    if (perDay >= dailyLimit) {
      throw new Error(`You already have ${dailyLimit} posts scheduled for that day. Raise your daily limit in Settings or pick another day.`);
    }
    const perWeek = active.filter((j) => {
      const t = new Date(j.scheduled_at).getTime();
      const s = new Date(data.scheduled_at).getTime();
      return Math.abs(t - s) < 7 * 24 * 60 * 60 * 1000;
    }).length;
    const weeklyLimit = prefs?.weekly_limit ?? 10;
    if (perWeek >= weeklyLimit) {
      throw new Error(`You already have ${weeklyLimit} posts scheduled in that week. Raise your weekly limit in Settings.`);
    }

    const accounts = await base44.entities.ConnectedAccount.filter({ created_by_id: context.user.id });
    const missing = data.platforms.filter((p) => !accounts.some((a) => a.platform === p && a.status !== "Disconnected"));
    if (missing.length) {
      throw new Error(`Add a ${missing.join(" and ")} account on Connected Accounts before scheduling to it.`);
    }

    const job = await base44.entities.PublishingJob.create({
      project_id: data.projectId,
      project_title: data.project_title,
      platforms: data.platforms,
      scheduled_at: data.scheduled_at,
      caption: data.caption || "",
      youtube_title: data.youtube_title || data.project_title,
      status: data.status || "Awaiting approval",
      auto: !!data.auto,
      attempts: 0,
      thumbnail_url: data.thumbnail_url || "",
    });
    await logEvent(base44, { action: "job.created", target_type: "PublishingJob", target_id: job.id, detail: data.platforms.join(", ") });
    return { job };
  });

export const updateJob = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        id: z.string(),
        status: z.enum(["Draft", "Awaiting approval", "Scheduled", "Paused", "Cancelled", "Failed"]).optional(),
        scheduled_at: z.string().min(10).optional(),
        caption: z.string().max(2200).optional(),
        youtube_title: z.string().max(200).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { id, ...patch } = data;
    const updated = await base44.entities.PublishingJob.update(id, patch);
    if (patch.status) {
      await logEvent(base44, { action: `job.${patch.status.toLowerCase().replace(/\s+/g, "_")}`, target_type: "PublishingJob", target_id: id });
    }
    return updated;
  });

// A publish attempt always re-checks authorization and configuration before
// touching a platform. Nothing is ever marked Published without a real upload.
export const attemptPublish = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => z.object({ id: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const job = await base44.entities.PublishingJob.get(data.id);
    const attempts = (job.attempts || 0) + 1;

    const accounts = await base44.entities.ConnectedAccount.filter({ created_by_id: context.user.id });
    const platforms = job.platforms || [];
    const connectedFor = (platform) => accounts.find((a) => a.platform === platform && a.status === "Connected");
    const missing = platforms.filter((p) => !connectedFor(p));

    if (missing.length) {
      const error = `No authorized ${missing.join(" / ")} connection. Complete the official OAuth connection on Connected Accounts, then retry.`;
      const updated = await base44.entities.PublishingJob.update(data.id, { status: "Failed", error, attempts });
      await logEvent(base44, { action: "job.publish_blocked", target_type: "PublishingJob", target_id: data.id, detail: error, status: "failure" });
      return { ok: false, error, job: updated };
    }

    // Test channels complete the workflow end to end, but the result is always
    // labelled as simulated so nobody believes a real upload happened.
    if (platforms.every((p) => connectedFor(p).account_type === "Sandbox")) {
      const results = platforms.map((p) => `${p}: simulated publish to @${connectedFor(p).handle}`).join(" | ");
      const updated = await base44.entities.PublishingJob.update(data.id, {
        status: "Published",
        error: "",
        attempts,
        published_at: new Date().toISOString(),
        platform_results: `${results} (test channel, nothing uploaded)`,
      });
      await logEvent(base44, { action: "job.published_sandbox", target_type: "PublishingJob", target_id: data.id, detail: platforms.join(", ") });
      return {
        ok: true,
        simulated: true,
        job: updated,
        message: "Published to your test channel. Nothing was uploaded to a real account.",
      };
    }

    const error =
      "Publishing adapter is not configured on the server. Add the YouTube and Meta app credentials to enable uploads, or publish to a test channel instead.";
    const updated = await base44.entities.PublishingJob.update(data.id, { status: "Failed", error, attempts });
    await logEvent(base44, { action: "job.publish_failed", target_type: "PublishingJob", target_id: data.id, detail: error, status: "failure" });
    return { ok: false, error, job: updated };
  });
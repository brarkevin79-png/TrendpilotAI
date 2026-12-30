import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { resolvePlan } from "@/lib/plans";
import { ensureWorkspace, usageThisMonth, logEvent, currentMonth } from "@/lib/plan.server";

export const getWorkspace = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { prefs, subscription } = await ensureWorkspace(base44, context.user);
    const usage = await usageThisMonth(base44);
    const plan = resolvePlan(subscription, context.user);
    return {
      prefs,
      subscription,
      usage,
      plan: { id: plan.id, name: plan.name, limits: plan.limits, owner: Boolean(plan.owner) },
      month: currentMonth(),
    };
  });

const prefsSchema = z.object({
  niche: z.string().max(120).optional(),
  audience: z.string().max(300).optional(),
  language: z.string().max(60).optional(),
  video_length: z.enum(["15", "30", "45", "60"]).optional(),
  video_style: z.string().max(60).optional(),
  voiceover: z.string().max(40).optional(),
  voice: z.enum(["river", "honey", "sunny", "storm", "spark"]).optional(),
  tone: z.string().max(40).optional(),
  posting_frequency: z.string().max(40).optional(),
  platforms: z.array(z.string().max(30)).max(6).optional(),
  timezone: z.string().max(80).optional(),
  brand_color: z.string().max(20).optional(),
  logo_url: z.string().max(500).optional(),
  cover_image_uri: z.string().max(500).optional(),
  watermark: z.boolean().optional(),
  auto_publish: z.boolean().optional(),
  auto_trends: z.boolean().optional(),
  daily_limit: z.number().min(0).max(50).optional(),
  weekly_limit: z.number().min(0).max(200).optional(),
  onboarding_complete: z.boolean().optional(),
});

export const savePreferences = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => prefsSchema.parse(data))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { prefs } = await ensureWorkspace(base44, context.user);
    if (prefs) return base44.entities.UserPreferences.update(prefs.id, data);
    return base44.entities.UserPreferences.create({ niche: "General", ...data });
  });

export const addConnectedAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        platform: z.enum(["YouTube", "Instagram"]),
        handle: z.string().min(2).max(120),
        channel_name: z.string().max(160).optional(),
        url: z.string().max(300).optional(),
        mode: z.enum(["live", "sandbox"]).optional(),
        followers: z.number().min(0).max(1000000000).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { subscription } = await ensureWorkspace(base44, context.user);
    const limits = resolvePlan(subscription, context.user).limits;
    const handle = data.handle.replace(/^@/, "").trim();
    if (!/^[A-Za-z0-9._-]{2,60}$/.test(handle)) {
      throw new Error("Use a handle with letters, numbers, dots, dashes or underscores, no spaces.");
    }
    const sandbox = data.mode === "sandbox";
    const existing = await base44.entities.ConnectedAccount.filter({ created_by_id: context.user.id });
    const active = existing.filter((a) => a.status !== "Disconnected");

    // Test channels are for trying the workflow out: one per platform, and they
    // never consume the plan's allowance for real channels.
    if (sandbox) {
      if (active.some((a) => a.platform === data.platform && a.account_type === "Sandbox")) {
        throw new Error(`You already have a ${data.platform} test channel. Remove it before creating another.`);
      }
    } else if (limits.accounts !== null && active.filter((a) => a.account_type !== "Sandbox").length >= limits.accounts) {
      throw new Error(`Your plan includes ${limits.accounts} connected channel${limits.accounts === 1 ? "" : "s"}. Disconnect one or upgrade to add another.`);
    }

    const account = await base44.entities.ConnectedAccount.create({
      platform: data.platform,
      handle,
      channel_name: data.channel_name || handle,
      notes: sandbox
        ? "Sandbox test channel — publishes are simulated, nothing is uploaded."
        : data.url
          ? `Public profile: ${data.url}`
          : "",
      account_type: sandbox ? "Sandbox" : "Live",
      status: sandbox ? "Connected" : "Pending authorization",
      ...(sandbox ? { followers: data.followers || 0 } : {}),
      connected_at: new Date().toISOString(),
    });
    await logEvent(base44, {
      action: sandbox ? "account.sandbox_created" : "account.added",
      target_type: "ConnectedAccount",
      target_id: account.id,
      detail: data.platform,
    });
    return account;
  });

export const setAccountStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({ id: z.string(), status: z.enum(["Pending authorization", "Needs re-auth", "Error", "Disconnected"]) })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const patch = { status: data.status };
    if (data.status === "Disconnected") patch.notes = "Access revoked by the user.";
    const updated = await base44.entities.ConnectedAccount.update(data.id, patch);
    await logEvent(base44, { action: `account.${data.status === "Disconnected" ? "disconnected" : "status_changed"}`, target_type: "ConnectedAccount", target_id: data.id, detail: data.status });
    return updated;
  });

export const saveAnalytics = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        entries: z
          .array(
            z.object({
              platform: z.enum(["YouTube", "Instagram"]),
              title: z.string().min(1).max(200),
              project_id: z.string().optional(),
              views: z.number().min(0).max(1000000000).optional(),
              likes: z.number().min(0).max(100000000).optional(),
              comments: z.number().min(0).max(10000000).optional(),
              shares: z.number().min(0).max(10000000).optional(),
              watch_time_seconds: z.number().min(0).max(1000000000).optional(),
              subscribers_gained: z.number().min(-1000000).max(1000000).optional(),
              published_at: z.string().optional(),
            }),
          )
          .min(1)
          .max(50),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const rows = data.entries.map((e) => ({ ...e, data_source: "Manual entry" }));
    const created = await base44.entities.SocialAnalytic.bulkCreate(rows);
    await logEvent(base44, { action: "analytics.imported", target_type: "SocialAnalytic", detail: `${rows.length} rows` });
    return created;
  });

const OWNED_ENTITIES = [
  "VideoScene",
  "VideoProject",
  "VideoScript",
  "ContentIdea",
  "PublishingJob",
  "SocialAnalytic",
  "GrowthReport",
  "CompetitorProfile",
  "TrendResearch",
  "ConnectedAccount",
  "AiUsage",
  "UserPreferences",
  "Subscription",
];

async function deleteOwnedRecords(svc, userId) {
  for (const name of OWNED_ENTITIES) {
    await svc.entities[name].deleteMany({ created_by_id: userId });
  }
}

export const deleteWorkspaceData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const userId = context.user.id;
    await deleteOwnedRecords(base44.asServiceRole, userId);
    await logEvent(base44, { action: "account.data_deleted", target_type: "User", target_id: userId });
    return { ok: true };
  });

// Erases the caller's own records and then the Base44 account itself. The app
// owner's account is refused by the platform, so that error reaches the UI.
export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const svc = base44.asServiceRole;
    const userId = context.user.id;
    await deleteOwnedRecords(svc, userId);
    await logEvent(base44, { action: "account.deleted", target_type: "User", target_id: userId });
    await svc.entities.User.delete(userId);
    return { ok: true };
  });
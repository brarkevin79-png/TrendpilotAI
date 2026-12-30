import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const requireAdmin = (user) => {
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Administrator access only."), { status: 403 });
  }
};

export const adminOverview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const svc = context.getBase44().asServiceRole;

    const [subscriptions, projects, accounts, jobs, logs, usageRows] = await Promise.all([
      svc.entities.Subscription.list({ sort: "-created_date", limit: 200 }),
      svc.entities.VideoProject.list({ sort: "-created_date", limit: 200 }),
      svc.entities.ConnectedAccount.list({ sort: "-created_date", limit: 200 }),
      svc.entities.PublishingJob.list({ sort: "-created_date", limit: 200 }),
      svc.entities.AuditLog.list({ sort: "-created_date", limit: 40 }),
      svc.entities.AiUsage.list({ sort: "-created_date", limit: 500 }),
    ]);

    // The platform keeps app users behind its own endpoints, so the workspace's
    // people are counted from the records they own instead.
    const activeUsers = new Set();
    for (const row of [...subscriptions, ...projects, ...accounts, ...jobs, ...usageRows]) {
      if (row.created_by_id) activeUsers.add(row.created_by_id);
    }

    const month = new Date().toISOString().slice(0, 7);
    const usageByKind = {};
    for (const row of usageRows) {
      if (row.month !== month) continue;
      usageByKind[row.kind] = (usageByKind[row.kind] || 0) + (row.units || 1);
    }

    const planCounts = {};
    for (const sub of subscriptions) {
      const plan = sub.plan || "free";
      planCounts[plan] = (planCounts[plan] || 0) + 1;
    }

    return {
      subscriptions,
      planCounts,
      stats: {
        users: activeUsers.size,
        paidSubscriptions: subscriptions.filter((s) => s.plan !== "free" && s.status === "active").length,
        projects: projects.length,
        videosThisMonth: projects.filter((p) => (p.created_date || "").slice(0, 7) === month).length,
        accounts: accounts.length,
        pendingAccounts: accounts.filter((a) => a.status !== "Connected" && a.status !== "Disconnected").length,
        failedJobs: jobs.filter((j) => j.status === "Failed").length,
        scheduledJobs: jobs.filter((j) => j.status === "Scheduled").length,
        publishedJobs: jobs.filter((j) => j.status === "Published").length,
        aiCallsThisMonth: Object.values(usageByKind).reduce((a, b) => a + b, 0),
      },
      usageByKind,
      failedJobs: jobs.filter((j) => j.status === "Failed").slice(0, 10),
      accounts: accounts.slice(0, 20),
      logs,
      month,
    };
  });

export const adminInvite = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => z.object({ email: z.string().email(), role: z.enum(["user", "admin"]) }).parse(data))
  .handler(async ({ data, context }) => {
    requireAdmin(context.user);
    const base44 = context.getBase44();
    await base44.users.inviteUser(data.email, data.role);
    return { ok: true };
  });
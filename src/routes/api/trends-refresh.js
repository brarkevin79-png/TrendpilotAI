import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { invokeJson, trendSchema } from "@/lib/llm.server";
import { buildTrendPrompt, normalizeTrendRows, TREND_MODEL } from "@/lib/trends.server";
import { resolvePlan } from "@/lib/plans";
import { currentMonth, pickSubscription } from "@/lib/plan.server";

// Scheduled refresh: pulls live trend research for every creator who has a niche
// and auto-refresh switched on. Called by the "Daily trend refresh" workflow.
const MIN_HOURS_BETWEEN_RUNS = 20;
const MAX_CREATORS_PER_RUN = 25;

const hoursSince = (iso) => (Date.now() - new Date(iso).getTime()) / 36e5;

export const Route = createFileRoute("/api/trends-refresh")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const client = context.getBase44();
        const svc = client.asServiceRole;
        const { items: prefsList = [] } = await svc.entities.UserPreferences.list({ limit: 200 });

        const eligible = prefsList
          .filter((p) => p.created_by_id && p.niche && p.niche !== "General" && p.auto_trends !== false)
          .slice(0, MAX_CREATORS_PER_RUN);

        const summary = { creators: eligible.length, refreshed: 0, skipped: 0, topics: 0, errors: [] };

        for (const prefs of eligible) {
          const userId = prefs.created_by_id;
          try {
            const recent = await svc.entities.TrendResearch.filter(
              { created_by_id: userId },
              { sort: "-created_date", limit: 25 },
            );
            const recentRows = recent.items || [];
            if (recentRows[0]?.created_date && hoursSince(recentRows[0].created_date) < MIN_HOURS_BETWEEN_RUNS) {
              summary.skipped += 1;
              continue;
            }

            const [subscriptions, owner] = await Promise.all([
              svc.entities.Subscription.filter({ created_by_id: userId }),
              svc.entities.User.get(userId).catch(() => null),
            ]);
            const plan = resolvePlan(pickSubscription(subscriptions), owner);
            const used = await svc.entities.AiUsage.count({
              created_by_id: userId,
              month: currentMonth(),
              kind: "trend",
            });
            if (plan.limits.trends !== null && used >= plan.limits.trends) {
              summary.skipped += 1;
              continue;
            }

            const result = await invokeJson(client, {
              prompt: buildTrendPrompt({
                niche: prefs.niche,
                audience: prefs.audience,
                language: prefs.language,
                date: new Date().toISOString().slice(0, 10),
              }),
              schema: trendSchema,
              model: TREND_MODEL,
              internet: true,
            });

            const seen = new Set(recentRows.map((row) => String(row.topic || "").trim().toLowerCase()));
            const fresh = normalizeTrendRows(result, prefs.niche).filter(
              (row) => row.topic && !seen.has(row.topic.trim().toLowerCase()),
            );
            if (!fresh.length) {
              summary.skipped += 1;
              continue;
            }

            await svc.entities.TrendResearch.bulkCreate(fresh.map((row) => ({ ...row, created_by_id: userId })));
            await svc.entities.AiUsage.create({
              kind: "trend",
              model: TREND_MODEL,
              units: 1,
              month: currentMonth(),
              detail: `auto refresh · ${prefs.niche}`,
              created_by_id: userId,
            });
            await svc.entities.UserPreferences.update(prefs.id, { last_trend_refresh: new Date().toISOString() });

            summary.refreshed += 1;
            summary.topics += fresh.length;
          } catch (error) {
            summary.errors.push({ user: userId, message: error?.message || "unknown error" });
          }
        }

        return Response.json({ ok: true, ...summary });
      },
    },
  },
});
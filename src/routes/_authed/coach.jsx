import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain, Lightbulb, Loader2, Lock, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { generateGrowthReport } from "@/lib/ai-fns";
import { workspaceQuery } from "@/lib/workspace";
import PageHeader from "@/components/app/PageHeader";
import EmptyState from "@/components/app/EmptyState";
import { formatDate } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/coach")({
  component: CoachPage,
});

function CoachPage() {
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const allowed = workspace?.plan?.limits?.growthCoach;

  const reportsQuery = useQuery({
    queryKey: ["growth-reports"],
    queryFn: async () => (await base44.entities.GrowthReport.list({ sort: "-created_date", limit: 8 })).items || [],
  });

  const generate = useMutation({
    mutationFn: () => generateGrowthReport(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["growth-reports"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });

  const reports = reportsQuery.data || [];
  const latest = reports[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Growth Coach"
        title="What your own data says to make next"
        description="The coach analyses the metrics you have imported or synced, then recommends topics, hooks, lengths and the next video. It never promises viral growth."
        actions={
          allowed && (
            <Button
              onClick={() => generate.mutate()}
              disabled={generate.isPending}
              className="btn-glow rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
            >
              {generate.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
              {generate.isPending ? "Analysing…" : "Generate weekly report"}
            </Button>
          )
        }
      />

      {!allowed && (
        <div className="rounded-2xl border border-brand/25 bg-gradient-to-r from-brand/[0.12] to-brand2/[0.05] p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/20 text-brand">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-heading text-[15px] font-semibold text-white">Growth Coach is a Pro feature</h2>
              <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-slate-400">
                Upgrade to Pro to unlock weekly performance reports, competitor research and advanced trend analysis.
              </p>
              <Button asChild size="sm" className="mt-3 rounded-lg bg-white text-slate-900 hover:bg-white/90">
                <Link to="/billing">View plans</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {generate.isError && (
        <p className="rounded-xl border border-amber-400/25 bg-amber-400/[0.08] px-3 py-2.5 text-[12px] text-amber-100">
          {generate.error?.message || "Could not generate the report."}
        </p>
      )}

      {reportsQuery.isLoading && (
        <div className="flex items-center gap-2 text-[12.5px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading reports…
        </div>
      )}

      {!reportsQuery.isLoading && !reports.length && (
        <EmptyState
          icon={Brain}
          title="No growth report yet"
          description={
            allowed
              ? "Import at least one video's metrics on the Analytics page, then run the coach to get your first weekly report."
              : "Once you're on Pro, the coach reads your channel metrics and writes a weekly action plan."
          }
          action={
            allowed ? (
              <Button asChild size="sm" className="rounded-lg bg-brand text-white hover:bg-brand/90">
                <Link to="/analytics">Import metrics</Link>
              </Button>
            ) : null
          }
        />
      )}

      {latest && (
        <section className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.045] to-white/[0.015] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/20 text-brand">
                <Brain className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Latest report</p>
                <p className="text-[11px] text-slate-400">{formatDate(latest.created_date)}</p>
              </div>
            </div>
            <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10.5px] text-slate-400">
              Based on your imported data
            </span>
          </div>

          <h2 className="mt-4 font-heading text-lg font-semibold leading-snug text-white">{latest.headline}</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-300">{latest.summary}</p>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">Recommended actions</p>
              <ul className="mt-2 space-y-1.5">
                {(latest.recommendations || []).map((r, i) => (
                  <li key={i} className="flex gap-2 text-[12px] leading-relaxed text-slate-300">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand2">Next video</p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-slate-300">{latest.next_video}</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">Patterns</p>
                <dl className="mt-1.5 space-y-1 text-[11.5px]">
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-slate-500">Topics</dt>
                    <dd className="text-slate-300">{(latest.best_topics || []).join(", ") || "Not enough data"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-slate-500">Hooks</dt>
                    <dd className="text-slate-300">{(latest.best_hooks || []).join(" · ") || "Not enough data"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-slate-500">Lengths</dt>
                    <dd className="text-slate-300">{latest.best_lengths || "Not enough data"}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {latest.data_coverage && (
            <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[11px] leading-relaxed text-amber-100/80">
              Data gaps: {latest.data_coverage}
            </p>
          )}
        </section>
      )}

      {reports.length > 1 && (
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <h2 className="font-heading text-[14px] font-semibold text-white">Earlier reports</h2>
          <div className="mt-2 divide-y divide-white/[0.05]">
            {reports.slice(1).map((r) => (
              <div key={r.id} className="flex items-start gap-3 py-2.5">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-slate-200">{r.headline}</p>
                  <p className="line-clamp-1 text-[11px] text-slate-500">{r.summary}</p>
                </div>
                <span className="shrink-0 text-[10px] text-slate-600">{formatDate(r.created_date)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="text-[11px] leading-relaxed text-slate-600">
        Growth Coach recommendations are based only on the data available in your workspace. Results depend on your content,
        audience and consistency — no growth outcome is guaranteed.
      </p>
    </div>
  );
}
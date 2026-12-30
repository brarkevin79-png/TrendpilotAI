import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  Clapperboard,
  Eye,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { workspaceQuery } from "@/lib/workspace";
import { limitText } from "@/lib/plans";
import PageHeader from "@/components/app/PageHeader";
import StatCard from "@/components/app/StatCard";
import ScoreRing from "@/components/app/ScoreRing";
import StatusPill, { formatDateTime, formatNumber, relativeTime } from "@/components/app/StatusPill";
import EmptyState from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/dashboard")({
  component: DashboardPage,
});

const useDashboardData = () =>
  useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const [trends, projects, jobs, analytics, accounts] = await Promise.all([
        base44.entities.TrendResearch.list({ sort: "-created_date", limit: 4 }),
        base44.entities.VideoProject.list({ sort: "-created_date", limit: 4 }),
        base44.entities.PublishingJob.filter(
          { status: { $in: ["Scheduled", "Awaiting approval", "Processing", "Published"] } },
          { sort: "-scheduled_at", limit: 5 },
        ),
        base44.entities.SocialAnalytic.aggregate({ groupBy: "platform", sum: ["views", "likes", "comments", "shares"] }),
        base44.entities.ConnectedAccount.list().catch(() => []),
      ]);
      return {
        trends: trends.items || [],
        projects: projects.items || [],
        jobs: jobs.items || [],
        analytics: analytics.rows || [],
        accounts: accounts.filter((a) => a.status !== "Disconnected"),
      };
    },
  });

function DashboardPage() {
  const { user } = useAuth();
  const { data: workspace } = useQuery(workspaceQuery);
  const { data, isLoading } = useDashboardData();

  const prefs = workspace?.prefs;
  const plan = workspace?.plan;
  const usage = workspace?.usage || {};
  const totalViews = (data?.analytics || []).reduce((s, r) => s + (r.sum_views || 0), 0);
  const scheduled = (data?.jobs || []).filter((j) => ["Scheduled", "Awaiting approval", "Processing"].includes(j.status));
  const firstName = (user?.full_name || "").split(" ")[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        description={
          prefs?.niche && prefs.niche !== "General"
            ? `Your AI content engine for ${prefs.niche.toLowerCase()} · ${prefs.posting_frequency || "your posting rhythm"}`
            : "Set your niche so every trend, idea and script is written for your channel."
        }
        actions={
          <>
            <Button asChild variant="outline" className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07]">
              <Link to="/trends">
                <TrendingUp className="mr-1.5 h-4 w-4 text-brand" /> Research trends
              </Link>
            </Button>
            <Button asChild className="btn-glow rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold">
              <Link to="/studio">
                <Plus className="mr-1.5 h-4 w-4" /> New video
              </Link>
            </Button>
          </>
        }
      />

      {!prefs?.onboarding_complete && (
        <div className="flex flex-col gap-3 rounded-2xl border border-brand/25 bg-gradient-to-r from-brand/[0.14] to-brand2/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/20 text-brand">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-white">Finish your setup to unlock better results</p>
              <p className="mt-0.5 text-[12px] text-slate-400">
                Niche, audience, tone and posting rhythm shape every AI output.
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="rounded-lg bg-white text-slate-900 hover:bg-white/90">
            <Link to="/onboarding">Complete setup</Link>
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Videos this month"
          value={`${usage.video || 0}${plan ? ` / ${limitText(plan.limits.videos)}` : ""}`}
          hint="AI renders included in your plan"
          icon={Clapperboard}
        />
        <StatCard
          label="In the queue"
          value={scheduled.length}
          hint={scheduled.length ? "Awaiting publish or approval" : "Nothing scheduled yet"}
          icon={CalendarDays}
          accent="blue"
        />
        <StatCard
          label="Reported views"
          value={formatNumber(totalViews)}
          hint={totalViews ? "From imported channel metrics" : "Import metrics in Analytics"}
          icon={Eye}
          accent="green"
        />
        <StatCard
          label="Connected accounts"
          value={`${data?.accounts?.length || 0}${plan ? ` / ${limitText(plan.limits.accounts)}` : ""}`}
          hint="YouTube and Instagram"
          icon={Link2}
          accent="amber"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-[15px] font-semibold text-white">Latest opportunities</h2>
              <p className="text-[11.5px] text-slate-500">Scored 0–100 from momentum, competition, fit and timing</p>
            </div>
            <Link to="/trends" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand hover:underline">
              Trend radar <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-4 space-y-2">
            {isLoading && (
              <div className="flex items-center gap-2 py-8 text-[12.5px] text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading your workspace…
              </div>
            )}
            {!isLoading && !data?.trends?.length && (
              <EmptyState
                icon={TrendingUp}
                title="No trends researched yet"
                description="Run your first trend search and TrendPilot will find current opportunities with sources and a score."
                action={
                  <Button asChild size="sm" className="rounded-lg bg-brand text-white hover:bg-brand/90">
                    <Link to="/trends">Research my niche</Link>
                  </Button>
                }
              />
            )}
            {(data?.trends || []).map((t) => (
              <div
                key={t.id}
                className="card-hover flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.015] p-3 hover:border-white/[0.14]"
              >
                <ScoreRing value={t.opportunity_score} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-white">{t.topic}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <StatusPill value={t.trend_direction} />
                    <StatusPill value={t.data_type} />
                    <span className="text-[10.5px] text-slate-500">{relativeTime(t.created_date)}</span>
                  </div>
                </div>
                <Button asChild size="sm" variant="ghost" className="shrink-0 rounded-lg text-brand hover:bg-brand/10">
                  <Link to="/ideas" search={{ trend: t.topic }}>
                    Create
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[15px] font-semibold text-white">Publishing queue</h2>
            <Link to="/calendar" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand hover:underline">
              Calendar <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-4 space-y-2">
            {!data?.jobs?.length && (
              <p className="rounded-xl border border-dashed border-white/[0.1] px-4 py-8 text-center text-[12.5px] text-slate-500">
                Nothing scheduled. Approve a finished video to add it to the queue.
              </p>
            )}
            {(data?.jobs || []).map((j) => (
              <div key={j.id} className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-1 text-[12.5px] font-medium text-white">{j.project_title}</p>
                  <StatusPill value={j.status} />
                </div>
                <p className="mt-1 text-[10.5px] text-slate-500">
                  {(j.platforms || []).join(" · ")} · {formatDateTime(j.scheduled_at, prefs?.timezone || "UTC")}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-[15px] font-semibold text-white">Continue creating</h2>
          <Link to="/studio" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand hover:underline">
            Video studio <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {!data?.projects?.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { n: "1", t: "Find a trend", d: "Research live topics in your niche.", to: "/trends" },
              { n: "2", t: "Generate a video", d: "Script, narration, scenes and captions.", to: "/studio" },
              { n: "3", t: "Approve & schedule", d: "Send it to Reels and Shorts.", to: "/calendar" },
            ].map((s) => (
              <Link
                key={s.n}
                to={s.to}
                className="card-hover group rounded-xl border border-white/[0.06] bg-white/[0.015] p-4"
              >
                <span className="font-heading text-[11px] text-brand">STEP {s.n}</span>
                <p className="mt-1 flex items-center gap-1 text-[12.5px] font-medium text-white">
                  {s.t}
                  <ArrowRight className="h-3 w-3 text-brand opacity-0 transition-opacity group-hover:opacity-100" />
                </p>
                <p className="mt-0.5 text-[11.5px] text-slate-500">{s.d}</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(data?.projects || []).map((p) => (
              <Link
                key={p.id}
                to="/studio/$projectId"
                params={{ projectId: p.id }}
                className="card-hover group rounded-xl border border-white/[0.06] bg-white/[0.015] p-3 hover:border-brand/30"
              >
                <div className="flex aspect-[9/16] max-h-36 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-[#241354] to-[#0A1830]">
                  <Clapperboard className="h-6 w-6 text-white/40 transition-transform group-hover:scale-110" />
                </div>
                <p className="mt-2.5 line-clamp-2 text-[12px] font-medium text-white">{p.title}</p>
                <div className="mt-1.5 flex items-center justify-between">
                  <StatusPill value={p.status} />
                  <span className="text-[10px] text-slate-500">{p.aspect_ratio}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
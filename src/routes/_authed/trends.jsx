import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkCheck, ExternalLink, Loader2, RefreshCw, Search, Sparkles, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { generateTrends } from "@/lib/ai-fns";
import { savePreferences } from "@/lib/server-fns";
import { workspaceQuery } from "@/lib/workspace";
import PageHeader from "@/components/app/PageHeader";
import ScoreRing from "@/components/app/ScoreRing";
import StatusPill, { formatDate, relativeTime } from "@/components/app/StatusPill";
import EmptyState from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authed/trends")({
  component: TrendsPage,
});

const NICHE_SUGGESTIONS = ["Technology", "Personal finance", "Business", "Fitness", "Motivation", "Education", "Travel", "History"];

function TrendsPage() {
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const [niche, setNiche] = useState("");
  const [audience, setAudience] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const p = workspace?.prefs;
    if (p) {
      setNiche((v) => v || (p.niche && p.niche !== "General" ? p.niche : ""));
      setAudience((v) => v || p.audience || "");
    }
  }, [workspace?.prefs]);

  const trendsQuery = useQuery({
    queryKey: ["trends", "list"],
    queryFn: async () => (await base44.entities.TrendResearch.list({ sort: "-created_date", limit: 40 })).items || [],
  });

  const research = useMutation({
    mutationFn: () =>
      generateTrends({
        data: { niche: niche.trim(), audience: audience.trim() || undefined, language: workspace?.prefs?.language || "English" },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trends"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const saveAuto = useMutation({
    mutationFn: (value) => savePreferences({ data: { auto_trends: value } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace"] }),
  });

  const toggleSave = useMutation({
    mutationFn: ({ id, saved }) => base44.entities.TrendResearch.update(id, { saved }),
    onMutate: async ({ id, saved }) => {
      await queryClient.cancelQueries({ queryKey: ["trends", "list"] });
      const previous = queryClient.getQueryData(["trends", "list"]);
      queryClient.setQueryData(["trends", "list"], (rows = []) =>
        rows.map((row) => (row.id === id ? { ...row, saved } : row)),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(["trends", "list"], context.previous);
      toast.error(error?.message || "Could not update this topic.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["trends"] }),
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.TrendResearch.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["trends", "list"] });
      const previous = queryClient.getQueryData(["trends", "list"]);
      queryClient.setQueryData(["trends", "list"], (rows = []) => rows.filter((row) => row.id !== id));
      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(["trends", "list"], context.previous);
      toast.error(error?.message || "Could not delete this topic.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["trends"] }),
  });

  const trends = (trendsQuery.data || []).filter((t) => (filter === "saved" ? t.saved : true));
  const used = workspace?.usage?.trend || 0;
  const limit = workspace?.plan?.limits?.trends;
  const prefs = workspace?.prefs;
  const autoTrends = prefs?.auto_trends !== false;
  const nicheLabel = prefs?.niche && prefs.niche !== "General" ? prefs.niche : "your niche";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trend radar"
        title="Find what's worth making next"
        description="Each topic is researched from live public sources and scored 0–100. Measured data and AI estimates are labelled separately."
        actions={
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-slate-400">
            {used} / {limit ?? "∞"} searches used this month
          </span>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
            <RefreshCw className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-white">Automatic trend refresh</p>
            <p className="mt-0.5 max-w-xl text-[11.5px] leading-relaxed text-slate-400">
              {autoTrends
                ? `Every morning at 6:00 AM (${prefs?.timezone || "UTC"}) TrendPilot pulls fresh live topics for ${nicheLabel}, so your radar is current before you plan.`
                : "Switch this on to pull fresh live topics for your niche every morning."}
              {prefs?.last_trend_refresh && ` Last refreshed ${relativeTime(prefs.last_trend_refresh)}.`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 pl-12 sm:pl-0">
          <span className="text-[11px] text-slate-500">{autoTrends ? "On" : "Off"}</span>
          <Switch
            checked={autoTrends}
            disabled={saveAuto.isPending}
            onCheckedChange={(value) => saveAuto.mutate(value)}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <Label className="text-[12px] text-slate-300">Niche</Label>
            <Input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. Personal finance"
              className="mt-1.5 border-white/10 bg-[#0A0F22] text-white placeholder:text-slate-600"
            />
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Audience (optional)</Label>
            <Input
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. People paying off debt in their 30s"
              className="mt-1.5 border-white/10 bg-[#0A0F22] text-white placeholder:text-slate-600"
            />
          </div>
          <Button
            type="button"
            disabled={research.isPending || niche.trim().length < 2}
            onClick={() => research.mutate()}
            className="btn-glow h-10 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
          >
            {research.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Search className="mr-1.5 h-4 w-4" />}
            {research.isPending ? "Researching…" : "Research trends"}
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {NICHE_SUGGESTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNiche(n)}
              className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[11px] text-slate-400 transition-colors hover:border-brand/40 hover:text-white"
            >
              {n}
            </button>
          ))}
        </div>

        {research.isPending && (
          <div className="mt-4 rounded-xl border border-brand/20 bg-brand/[0.06] p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-medium text-white">
              <Sparkles className="h-4 w-4 animate-pulse text-brand" /> Researching live sources for {niche}
            </p>
            <p className="mt-1 text-[11.5px] text-slate-400">
              Searching recent news, search-interest reporting and social conversation. This usually takes 20–60 seconds.
            </p>
          </div>
        )}

        {research.isError && (
          <p className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
            {research.error?.message || "Trend research failed. Please try again."}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {[
            { id: "all", label: "All topics" },
            { id: "saved", label: "Saved" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                filter === f.id ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">{trends.length} topics</p>
      </div>

      {trendsQuery.isLoading && (
        <div className="flex items-center gap-2 text-[12.5px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading research…
        </div>
      )}

      {!trendsQuery.isLoading && !trends.length && (
        <EmptyState
          icon={Search}
          title={filter === "saved" ? "No saved topics yet" : "No trends researched yet"}
          description={
            filter === "saved"
              ? "Save a topic from your research to keep it in your idea library."
              : "Enter your niche above and run a search. You'll get current topics with sources, momentum, competition and a suggested angle."
          }
        />
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {trends.map((t) => (
          <article key={t.id} className="flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <div className="flex items-start gap-3">
              <ScoreRing value={t.opportunity_score} size={48} />
              <div className="min-w-0 flex-1">
                <h3 className="text-[14px] font-semibold leading-snug text-white">{t.topic}</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <StatusPill value={t.trend_direction} />
                  <StatusPill value={t.competition} />
                  <StatusPill value={t.data_type} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleSave.mutate({ id: t.id, saved: !t.saved })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-brand"
                aria-label={t.saved ? "Remove from saved" : "Save topic"}
              >
                {t.saved ? <BookmarkCheck className="h-4 w-4 text-brand" /> : <Bookmark className="h-4 w-4" />}
              </button>
            </div>

            <p className="selectable-text mt-3 text-[12.5px] leading-relaxed text-slate-400">{t.explanation}</p>

            <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#0A0F22] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">Suggested angle</p>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-300">{t.suggested_angle}</p>
            </div>

            <dl className="mt-3 grid gap-1.5 text-[11px]">
              <div className="flex gap-1.5">
                <dt className="w-24 shrink-0 text-slate-500">Popularity</dt>
                <dd className="text-slate-300">{t.popularity_metric || "No measured figure available"}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="w-24 shrink-0 text-slate-500">Score basis</dt>
                <dd className="text-slate-300">{t.score_breakdown || "—"}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="w-24 shrink-0 text-slate-500">Season</dt>
                <dd className="text-slate-300">{t.seasonal_note || "Not seasonal"}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="w-24 shrink-0 text-slate-500">Source</dt>
                <dd className="min-w-0 text-slate-300">
                  {t.source_url ? (
                    <a
                      href={t.source_url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 break-all text-brand2 hover:underline"
                    >
                      {t.source_name || t.source_url} <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ) : (
                    <span>{t.source_name || "No live source retrieved"}</span>
                  )}
                  <span className="text-slate-600"> · {formatDate(t.research_date || t.created_date)}</span>
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-3">
              <Button asChild size="sm" className="rounded-lg bg-brand/20 text-brand hover:bg-brand/30">
                <Link to="/ideas" search={{ trend: t.topic }}>
                  <Wand2 className="mr-1.5 h-3.5 w-3.5" /> Create video
                </Link>
              </Button>
              <button
                type="button"
                onClick={() => remove.mutate(t.id)}
                className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                aria-label="Delete topic"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
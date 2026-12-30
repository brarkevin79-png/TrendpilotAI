import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, Lock, Search, Target, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { researchCompetitor } from "@/lib/ai-fns";
import { workspaceQuery } from "@/lib/workspace";
import PageHeader from "@/components/app/PageHeader";
import EmptyState from "@/components/app/EmptyState";
import StatusPill, { formatDate } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/competitors")({
  component: CompetitorsPage,
});

function CompetitorsPage() {
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const allowed = workspace?.plan?.limits?.competitor;
  const [platform, setPlatform] = useState("YouTube");
  const [handle, setHandle] = useState("");
  const [url, setUrl] = useState("");

  const profilesQuery = useQuery({
    queryKey: ["competitors"],
    queryFn: async () => (await base44.entities.CompetitorProfile.list({ sort: "-created_date", limit: 20 })).items || [],
  });

  const research = useMutation({
    mutationFn: () => researchCompetitor({ data: { platform, handle: handle.trim(), url: url.trim() || undefined } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["competitors"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      setHandle("");
      setUrl("");
    },
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.CompetitorProfile.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["competitors"] }),
  });

  const profiles = profilesQuery.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Competitor research"
        title="Learn from public channels, stay original"
        description="Only public information is analysed. Recommendations are original ideas inspired by content gaps — never copies of another creator's videos or scripts."
      />

      {!allowed ? (
        <div className="rounded-2xl border border-brand/25 bg-gradient-to-r from-brand/[0.12] to-brand2/[0.05] p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/20 text-brand">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-heading text-[15px] font-semibold text-white">Competitor research is a Pro feature</h2>
              <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-slate-400">
                Upgrade to Pro or Agency to analyse public channels, spot content gaps and get original opportunities.
              </p>
              <Button asChild size="sm" className="mt-3 rounded-lg bg-white text-slate-900 hover:bg-white/90">
                <Link to="/billing">View plans</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
          <div className="grid gap-4 sm:grid-cols-[150px_1fr_1fr_auto] sm:items-end">
            <div>
              <Label className="text-[12px] text-slate-300">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger className="mt-1.5 border-white/10 bg-[#0A0F22] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                  <SelectItem value="YouTube">YouTube</SelectItem>
                  <SelectItem value="Instagram">Instagram</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[12px] text-slate-300">Public handle</Label>
              <Input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@channelhandle"
                className="mt-1.5 border-white/10 bg-[#0A0F22] text-white placeholder:text-slate-600"
              />
            </div>
            <div>
              <Label className="text-[12px] text-slate-300">Profile URL (optional)</Label>
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://youtube.com/@handle"
                className="mt-1.5 border-white/10 bg-[#0A0F22] text-white placeholder:text-slate-600"
              />
            </div>
            <Button
              disabled={research.isPending || handle.trim().length < 2}
              onClick={() => research.mutate()}
              className="btn-glow h-10 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
            >
              {research.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Search className="mr-1.5 h-4 w-4" />}
              {research.isPending ? "Researching…" : "Research"}
            </Button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            We never access private accounts, bypass platform restrictions or reproduce another creator's content. Public
            engagement figures are shown only when a reliable source exists.
          </p>
          {research.isError && (
            <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] text-rose-200">
              {research.error?.message || "Research failed. Please try again."}
            </p>
          )}
        </div>
      )}

      {profilesQuery.isLoading && (
        <div className="flex items-center gap-2 text-[12.5px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading research…
        </div>
      )}

      {!profilesQuery.isLoading && !profiles.length && (
        <EmptyState
          icon={Target}
          title="No competitor research yet"
          description="Enter a public channel handle to see its themes, cadence, gaps and original opportunities for your own channel."
        />
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {profiles.map((p) => (
          <article key={p.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[13.5px] font-semibold text-white">
                  {p.platform} · @{p.handle}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {p.niche} · {formatDate(p.researched_at || p.created_date)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remove.mutate(p.id)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-rose-500/10 hover:text-rose-300"
                aria-label="Delete research"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {(p.themes || []).map((t) => (
                <span key={t} className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                  {t}
                </span>
              ))}
            </div>

            <dl className="mt-3 space-y-1.5 text-[11.5px]">
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 text-slate-500">Cadence</dt>
                <dd className="text-slate-300">{p.posting_frequency || "Not available"}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 text-slate-500">Formats</dt>
                <dd className="text-slate-300">{(p.formats || []).join(", ") || "Not available"}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 text-slate-500">Engagement</dt>
                <dd className="text-slate-300">{p.engagement_notes || "No reliable public data found"}</dd>
              </div>
            </dl>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.06] bg-[#0A0F22] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">Content gaps</p>
                <ul className="mt-1.5 space-y-1">
                  {(p.gaps || []).map((g, i) => (
                    <li key={i} className="text-[11.5px] leading-relaxed text-slate-300">
                      · {g}
                    </li>
                  ))}
                  {!p.gaps?.length && <li className="text-[11.5px] text-slate-500">No gaps identified</li>}
                </ul>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0A0F22] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">Original opportunities</p>
                <ul className="mt-1.5 space-y-1">
                  {(p.opportunities || []).map((o, i) => (
                    <li key={i} className="text-[11.5px] leading-relaxed text-slate-300">
                      · {o}
                    </li>
                  ))}
                  {!p.opportunities?.length && <li className="text-[11.5px] text-slate-500">None identified</li>}
                </ul>
              </div>
            </div>

            {p.data_notes && (
              <p className="mt-2.5 rounded-lg border border-white/[0.06] px-2.5 py-2 text-[10.5px] leading-relaxed text-slate-500">
                {p.data_notes}
              </p>
            )}

            {p.url && (
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-2.5 inline-flex items-center gap-1 text-[10.5px] text-brand2 hover:underline"
              >
                View public profile <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
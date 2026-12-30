import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format, startOfWeek } from "date-fns";
import { BarChart3, Instagram, Loader2, Plus, Youtube } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { saveAnalytics } from "@/lib/server-fns";
import PageHeader from "@/components/app/PageHeader";
import StatCard from "@/components/app/StatCard";
import EmptyState from "@/components/app/EmptyState";
import DataRow from "@/components/app/DataRow";
import { formatNumber } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/analytics")({
  component: AnalyticsPage,
});

const emptyRow = {
  platform: "YouTube",
  title: "",
  views: "",
  likes: "",
  comments: "",
  shares: "",
  watch_time_seconds: "",
  subscribers_gained: "",
  published_at: new Date().toISOString().slice(0, 10),
};

function AnalyticsPage() {
  const queryClient = useQueryClient();
  const [importOpen, setImportOpen] = useState(false);
  const [row, setRow] = useState(emptyRow);

  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => (await base44.entities.SocialAnalytic.list({ sort: "-created_date", limit: 300 })).items || [],
  });

  const accountsQuery = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => await base44.entities.ConnectedAccount.list(),
  });

  const importMutation = useMutation({
    mutationFn: () =>
      saveAnalytics({
        data: {
          entries: [
            {
              platform: row.platform,
              title: row.title.trim(),
              views: Number(row.views) || 0,
              likes: Number(row.likes) || 0,
              comments: Number(row.comments) || 0,
              shares: Number(row.shares) || 0,
              watch_time_seconds: Number(row.watch_time_seconds) || 0,
              subscribers_gained: Number(row.subscribers_gained) || 0,
              published_at: row.published_at ? new Date(row.published_at).toISOString() : undefined,
            },
          ],
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setRow(emptyRow);
      setImportOpen(false);
    },
  });

  const rows = analyticsQuery.data || [];

  const byPlatform = useMemo(() => {
    const map = { YouTube: { views: 0, likes: 0, comments: 0, shares: 0, subs: 0, count: 0 }, Instagram: { views: 0, likes: 0, comments: 0, shares: 0, subs: 0, count: 0 } };
    for (const r of rows) {
      const bucket = map[r.platform] || map.YouTube;
      bucket.views += r.views || 0;
      bucket.likes += r.likes || 0;
      bucket.comments += r.comments || 0;
      bucket.shares += r.shares || 0;
      bucket.subs += r.subscribers_gained || 0;
      bucket.count += 1;
    }
    return map;
  }, [rows]);

  const topVideos = useMemo(
    () => [...rows].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 8).map((r) => ({ name: r.title.slice(0, 22), views: r.views || 0 })),
    [rows],
  );

  const weekly = useMemo(() => {
    const map = new Map();
    for (const r of rows) {
      const date = r.published_at ? new Date(r.published_at) : new Date(r.created_date);
      if (Number.isNaN(date.getTime())) continue;
      const key = format(startOfWeek(date, { weekStartsOn: 1 }), "MMM d");
      const entry = map.get(key) || { week: key, views: 0, engagement: 0 };
      entry.views += r.views || 0;
      entry.engagement += (r.likes || 0) + (r.comments || 0) + (r.shares || 0);
      map.set(key, entry);
    }
    return [...map.values()];
  }, [rows]);

  const tracked = useMemo(
    () => [...rows].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 20),
    [rows],
  );

  const connected = (accountsQuery.data || []).filter((a) => a.status !== "Disconnected");
  const totalViews = byPlatform.YouTube.views + byPlatform.Instagram.views;
  const totalEngagement =
    byPlatform.YouTube.likes + byPlatform.YouTube.comments + byPlatform.YouTube.shares +
    byPlatform.Instagram.likes + byPlatform.Instagram.comments + byPlatform.Instagram.shares;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analytics"
        title="Channel performance"
        description="Instagram and YouTube are reported separately because their metrics mean different things. Numbers come from the platform APIs once connected, or from what you import."
        actions={
          <Button onClick={() => setImportOpen(true)} className="rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold">
            <Plus className="mr-1.5 h-4 w-4" /> Import metrics
          </Button>
        }
      />

      {!connected.length && (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-400/20 bg-amber-400/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] leading-relaxed text-amber-100/90">
            No social account is authorized yet, so live analytics are unavailable. Import your own numbers below to use the
            dashboard and Growth Coach.
          </p>
          <Button asChild size="sm" className="shrink-0 rounded-lg bg-amber-400/20 text-amber-100 hover:bg-amber-400/30">
            <Link to="/accounts">Connect accounts</Link>
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Reported views" value={formatNumber(totalViews)} hint={`${rows.length} videos tracked`} icon={BarChart3} />
        <StatCard label="Engagement" value={formatNumber(totalEngagement)} hint="Likes + comments + shares" accent="blue" />
        <StatCard
          label="Avg views / video"
          value={rows.length ? formatNumber(Math.round(totalViews / rows.length)) : "0"}
          hint="Across both platforms"
          accent="green"
        />
        <StatCard
          label="Subscribers gained"
          value={formatNumber(byPlatform.YouTube.subs + byPlatform.Instagram.subs)}
          hint="Self-reported where imported"
          accent="amber"
        />
      </div>

      {!rows.length ? (
        <EmptyState
          icon={BarChart3}
          title="No performance data yet"
          description="Connect an authorized YouTube or Instagram account for automatic insights, or import views and engagement manually to start analysing."
          action={
            <div className="flex gap-2">
              <Button onClick={() => setImportOpen(true)} size="sm" className="rounded-lg bg-brand text-white hover:bg-brand/90">
                Import metrics
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-lg border-white/15 text-white">
                <Link to="/accounts">Connect accounts</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2">
                <Youtube className="h-4 w-4 text-red-400" />
                <h2 className="font-heading text-[14px] font-semibold text-white">YouTube Shorts</h2>
                <span className="ml-auto text-[10.5px] text-slate-500">{byPlatform.YouTube.count} videos</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11.5px]">
                {[
                  ["Views", byPlatform.YouTube.views],
                  ["Likes", byPlatform.YouTube.likes],
                  ["Comments", byPlatform.YouTube.comments],
                  ["Subscribers", byPlatform.YouTube.subs],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                    <p className="text-[10px] text-slate-500">{label}</p>
                    <p className="mt-0.5 font-heading text-[15px] font-semibold text-white">{formatNumber(value)}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-pink-400" />
                <h2 className="font-heading text-[14px] font-semibold text-white">Instagram Reels</h2>
                <span className="ml-auto text-[10.5px] text-slate-500">{byPlatform.Instagram.count} videos</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11.5px]">
                {[
                  ["Views", byPlatform.Instagram.views],
                  ["Likes", byPlatform.Instagram.likes],
                  ["Comments", byPlatform.Instagram.comments],
                  ["Shares", byPlatform.Instagram.shares],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                    <p className="text-[10px] text-slate-500">{label}</p>
                    <p className="mt-0.5 font-heading text-[15px] font-semibold text-white">{formatNumber(value)}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <h2 className="font-heading text-[14px] font-semibold text-white">Top videos by views</h2>
              <div className="mt-3 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topVideos} margin={{ top: 4, right: 4, bottom: 4, left: -18 }}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 9 }} interval={0} angle={-12} textAnchor="end" height={44} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 9 }} />
                    <Tooltip
                      contentStyle={{ background: "#0A0F22", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, fontSize: 11 }}
                      labelStyle={{ color: "#e2e8f0" }}
                    />
                    <Bar dataKey="views" fill="#F97316" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <h2 className="font-heading text-[14px] font-semibold text-white">Weekly views and engagement</h2>
              <div className="mt-3 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weekly} margin={{ top: 4, right: 8, bottom: 4, left: -18 }}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="week" tick={{ fill: "#64748b", fontSize: 9 }} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 9 }} />
                    <Tooltip
                      contentStyle={{ background: "#0A0F22", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, fontSize: 11 }}
                      labelStyle={{ color: "#e2e8f0" }}
                    />
                    <Line type="monotone" dataKey="views" stroke="#F97316" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="engagement" stroke="#38BDF8" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <h2 className="font-heading text-[14px] font-semibold text-white">All tracked videos</h2>
            <div className="mt-3 space-y-2 sm:hidden">
              {tracked.map((r) => (
                <div key={r.id} className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
                  <p className="truncate text-[13px] font-medium text-white">{r.title}</p>
                  <div className="mt-1.5 space-y-1">
                    <DataRow label="Platform">{r.platform}</DataRow>
                    <DataRow label="Views">{formatNumber(r.views)}</DataRow>
                    <DataRow label="Likes">{formatNumber(r.likes)}</DataRow>
                    <DataRow label="Comments">{formatNumber(r.comments)}</DataRow>
                    <DataRow label="Source">{r.data_source}</DataRow>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-[11.5px]">
                <thead className="text-[10px] uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="pb-2 pr-3 font-medium">Title</th>
                    <th className="pb-2 pr-3 font-medium">Platform</th>
                    <th className="pb-2 pr-3 font-medium">Views</th>
                    <th className="pb-2 pr-3 font-medium">Likes</th>
                    <th className="pb-2 pr-3 font-medium">Comments</th>
                    <th className="pb-2 font-medium">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {tracked.map((r) => (
                      <tr key={r.id}>
                        <td className="max-w-[220px] truncate py-2 pr-3 text-slate-300">{r.title}</td>
                        <td className="py-2 pr-3 text-slate-500">{r.platform}</td>
                        <td className="py-2 pr-3 text-slate-300">{formatNumber(r.views)}</td>
                        <td className="py-2 pr-3 text-slate-500">{formatNumber(r.likes)}</td>
                        <td className="py-2 pr-3 text-slate-500">{formatNumber(r.comments)}</td>
                        <td className="py-2 text-slate-600">{r.data_source}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#0A0F22] text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">Import performance</DialogTitle>
            <DialogDescription className="text-slate-400">
              Add numbers from your platform dashboard. They are stored as self-reported metrics and labelled that way.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[12px] text-slate-300">Platform</Label>
                <Select value={row.platform} onValueChange={(v) => setRow((r) => ({ ...r, platform: v }))}>
                  <SelectTrigger className="mt-1.5 border-white/10 bg-[#070B18] text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                    <SelectItem value="YouTube">YouTube Shorts</SelectItem>
                    <SelectItem value="Instagram">Instagram Reels</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[12px] text-slate-300">Published date</Label>
                <Input
                  type="date"
                  value={row.published_at}
                  onChange={(e) => setRow((r) => ({ ...r, published_at: e.target.value }))}
                  className="mt-1.5 border-white/10 bg-[#070B18] text-white [color-scheme:dark]"
                />
              </div>
            </div>

            <div>
              <Label className="text-[12px] text-slate-300">Video title</Label>
              <Input
                value={row.title}
                onChange={(e) => setRow((r) => ({ ...r, title: e.target.value }))}
                placeholder="e.g. Why your phone battery dies fast"
                className="mt-1.5 border-white/10 bg-[#070B18] text-white placeholder:text-slate-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "views", label: "Views" },
                { key: "likes", label: "Likes" },
                { key: "comments", label: "Comments" },
                { key: "shares", label: "Shares" },
                { key: "watch_time_seconds", label: "Watch time (seconds)" },
                { key: "subscribers_gained", label: "Subscribers gained" },
              ].map((f) => (
                <div key={f.key}>
                  <Label className="text-[12px] text-slate-300">{f.label}</Label>
                  <Input
                    type="number"
                    min="0"
                    value={row[f.key]}
                    onChange={(e) => setRow((r) => ({ ...r, [f.key]: e.target.value }))}
                    className="mt-1.5 border-white/10 bg-[#070B18] text-white"
                  />
                </div>
              ))}
            </div>

            {importMutation.isError && (
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] text-rose-200">
                {importMutation.error?.message || "Could not save these metrics."}
              </p>
            )}
          </div>

          <DialogFooter className="mt-2">
            <Button variant="ghost" onClick={() => setImportOpen(false)} className="text-slate-300 hover:bg-white/[0.06]">
              Cancel
            </Button>
            <Button
              disabled={importMutation.isPending || !row.title.trim()}
              onClick={() => importMutation.mutate()}
              className="bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
            >
              {importMutation.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Save metrics
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
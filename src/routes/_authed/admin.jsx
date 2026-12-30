import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, AlertTriangle, Loader2, Shield, UserPlus, Users } from "lucide-react";
import { adminInvite, adminOverview } from "@/lib/admin-fns";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/app/PageHeader";
import StatCard from "@/components/app/StatCard";
import StatusPill, { formatDate } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/admin")({
  component: AdminPage,
});

function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === "admin";
  const [invite, setInvite] = useState({ email: "", role: "user" });

  const overview = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminOverview(),
    enabled: isAdmin,
  });

  const inviteUser = useMutation({
    mutationFn: () => adminInvite({ data: { email: invite.email.trim(), role: invite.role } }),
    onSuccess: () => {
      setInvite({ email: "", role: "user" });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8 text-center">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-white/[0.06] text-slate-300">
          <Shield className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-heading text-lg font-semibold text-white">Administrator access only</h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-slate-400">
          This area is limited to workspace administrators. Ask an admin to grant you the role if you need access.
        </p>
      </div>
    );
  }

  const data = overview.data;
  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Platform overview"
        description="Users, subscriptions, AI usage, failed jobs and platform connection status across the workspace."
        actions={
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-slate-400">
            {data?.month || ""}
          </span>
        }
      />

      {overview.isLoading && (
        <div className="flex items-center gap-2 text-[12.5px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading platform data…
        </div>
      )}
      {overview.isError && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-[12px] text-rose-200">
          {overview.error?.message || "Could not load admin data."}
        </p>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Users" value={stats.users} hint={`${stats.paidSubscriptions} paid subscriptions`} icon={Users} />
            <StatCard label="Videos this month" value={stats.videosThisMonth} hint={`${stats.projects} projects total`} accent="blue" />
            <StatCard label="AI calls this month" value={stats.aiCallsThisMonth} hint="All services combined" accent="green" />
            <StatCard label="Failed jobs" value={stats.failedJobs} hint={`${stats.scheduledJobs} scheduled`} accent="amber" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <h2 className="font-heading text-[14px] font-semibold text-white">Subscriptions by plan</h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {["free", "creator", "pro", "agency"].map((p) => (
                  <div key={p} className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-3 py-2">
                    <p className="text-[12px] sm:text-[10.5px] capitalize text-slate-500">{p}</p>
                    <p className="mt-0.5 font-heading text-[16px] font-semibold text-white">{data.planCounts[p] || 0}</p>
                  </div>
                ))}
              </div>

              <h3 className="mt-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">AI usage by service</h3>
              <div className="mt-2 space-y-1.5">
                {Object.entries(data.usageByKind || {}).length === 0 && (
                  <p className="text-[11.5px] text-slate-500">No AI usage recorded this month.</p>
                )}
                {Object.entries(data.usageByKind || {}).map(([kind, count]) => (
                  <div key={kind} className="flex items-center justify-between text-[11.5px]">
                    <span className="capitalize text-slate-400">{kind}</span>
                    <span className="text-slate-300">{count}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-300" />
                <h2 className="font-heading text-[14px] font-semibold text-white">Publishing errors</h2>
              </div>
              <div className="mt-2 space-y-2">
                {!data.failedJobs.length && <p className="text-[11.5px] text-slate-500">No failed publishing jobs.</p>}
                {data.failedJobs.map((j) => (
                  <div key={j.id} className="rounded-lg border border-white/[0.06] px-3 py-2">
                    <p className="text-[11.5px] font-medium text-slate-200">{j.project_title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] sm:text-[10.5px] text-rose-300/80">{j.error || "Unknown error"}</p>
                  </div>
                ))}
              </div>

              <h3 className="mt-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Platform connections</h3>
              <div className="mt-2 space-y-1.5">
                {!data.accounts.length && <p className="text-[11.5px] text-slate-500">No accounts registered yet.</p>}
                {data.accounts.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="truncate text-slate-400">
                      {a.platform} · @{a.handle}
                    </span>
                    <StatusPill value={a.status} />
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-[14px] font-semibold text-white">Users</h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <Input
                  value={invite.email}
                  onChange={(e) => setInvite((i) => ({ ...i, email: e.target.value }))}
                  placeholder="email@example.com"
                  className="h-8 w-52 border-white/10 bg-[#0A0F22] text-[11.5px] text-white placeholder:text-slate-600 max-sm:min-h-11 max-sm:w-full"
                />
                <Select value={invite.role} onValueChange={(v) => setInvite((i) => ({ ...i, role: v }))}>
                  <SelectTrigger className="h-8 w-24 border-white/10 bg-[#0A0F22] text-[11.5px] text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  disabled={inviteUser.isPending || !invite.email.includes("@")}
                  onClick={() => inviteUser.mutate()}
                  className="h-8 rounded-md bg-white/[0.08] px-2 text-[12px] sm:text-[11px] text-white hover:bg-white/[0.14] max-sm:min-h-11 max-sm:px-3"
                >
                  <UserPlus className="mr-1 h-3 w-3" /> Invite
                </Button>
              </div>
            </div>

            {inviteUser.isError && (
              <p className="mt-2 text-[12px] sm:text-[11px] text-rose-300">{inviteUser.error?.message || "Invite failed."}</p>
            )}
            {inviteUser.isSuccess && <p className="mt-2 text-[12px] sm:text-[11px] text-emerald-300">Invitation sent.</p>}

            <p className="mt-3 text-[12px] leading-relaxed text-slate-500">
              People, roles and access are managed from the app's App Users page in Base44. This overview counts the{" "}
              {stats.users} accounts that own records in the workspace.
            </p>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-brand" />
              <h2 className="font-heading text-[14px] font-semibold text-white">System activity</h2>
            </div>
            <div className="mt-2 divide-y divide-white/[0.05]">
              {!data.logs.length && <p className="py-4 text-[11.5px] text-slate-500">No activity recorded yet.</p>}
              {data.logs.map((log) => (
                <div key={log.id} className="flex items-start gap-2 py-2 text-[12px] sm:text-[11px]">
                  <span
                    className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${log.status === "failure" ? "bg-rose-500" : "bg-emerald-400"}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-300">{log.action}</p>
                    <p className="truncate text-slate-600">
                      {log.target_type} {log.detail ? `· ${log.detail}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-[12px] sm:text-[10px] text-slate-600">{formatDate(log.created_date)}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
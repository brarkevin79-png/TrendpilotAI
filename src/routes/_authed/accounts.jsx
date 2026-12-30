import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, FlaskConical, Instagram, Plus, Youtube } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { setAccountStatus } from "@/lib/server-fns";
import { workspaceQuery } from "@/lib/workspace";
import PageHeader from "@/components/app/PageHeader";
import AccountRow from "@/components/accounts/AccountRow";
import ConnectAccountDialog from "@/components/accounts/ConnectAccountDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/accounts")({
  component: AccountsPage,
});

const PLATFORMS = {
  YouTube: {
    icon: Youtube,
    title: "YouTube Shorts",
    eligibility:
      "A Google account with a YouTube channel. Authorisation uses official Google OAuth with the YouTube upload and analytics scopes.",
    permissions: "Upload videos, set title, description, tags and visibility, and read your channel analytics.",
    scopes: "youtube.upload · youtube.readonly · yt-analytics.readonly",
  },
  Instagram: {
    icon: Instagram,
    title: "Instagram Reels",
    eligibility:
      "An Instagram professional account (Business or Creator) linked to a Facebook Page. Personal accounts cannot publish through the Graph API.",
    permissions: "Publish Reels, read media insights and your account profile.",
    scopes: "instagram_basic · instagram_content_publish · instagram_manage_insights · pages_show_list",
  },
};

function AccountsPage() {
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const [addOpen, setAddOpen] = useState(false);

  const accountsQuery = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => await base44.entities.ConnectedAccount.list(),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["accounts"] });
    queryClient.invalidateQueries({ queryKey: ["workspace"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  };

  const setStatus = useMutation({
    mutationFn: ({ id, status }) => setAccountStatus({ data: { id, status } }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ["accounts"] });
      const previous = queryClient.getQueryData(["accounts"]);
      queryClient.setQueryData(["accounts"], (rows = []) =>
        rows.map((row) => (row.id === id ? { ...row, status } : row)),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(["accounts"], context.previous);
      toast.error(error?.message || "Could not change this channel's status.");
    },
    onSettled: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id) => base44.entities.ConnectedAccount.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["accounts"] });
      const previous = queryClient.getQueryData(["accounts"]);
      queryClient.setQueryData(["accounts"], (rows = []) => rows.filter((row) => row.id !== id));
      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(["accounts"], context.previous);
      toast.error(error?.message || "Could not remove this channel.");
    },
    onSettled: invalidate,
  });

  const accounts = accountsQuery.data || [];
  const limit = workspace?.plan?.limits?.accounts;
  const live = accounts.filter((a) => a.account_type !== "Sandbox");
  const liveActive = live.filter((a) => a.status !== "Disconnected").length;
  const sandboxCount = accounts.filter((a) => a.account_type === "Sandbox").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Connected accounts"
        title="Authorize your channels"
        description="Connect a real channel with the platforms' own sign-in, or spin up a test channel to try the whole workflow first."
        actions={
          <Button onClick={() => setAddOpen(true)} className="btn-glow rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold">
            <Plus className="mr-1.5 h-4 w-4" /> Connect a channel
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
        <div className="text-[11.5px] leading-relaxed text-slate-400">
          <p className="font-medium text-white">Test channels publish in sandbox</p>
          <p className="mt-1">
            A test channel lets you schedule, publish and read analytics without a real upload. Live channels use the
            official OAuth flows and never ask for your password.
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {Object.entries(PLATFORMS).map(([key, meta]) => {
          const list = accounts.filter((a) => a.platform === key);
          return (
            <section key={key} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.06] text-white">
                  <meta.icon className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-heading text-[14px] font-semibold text-white">{meta.title}</h2>
                  <p className="text-[10.5px] text-slate-500">
                    {list.length} account{list.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">{meta.eligibility}</p>
              <div className="mt-2.5 rounded-lg border border-white/[0.06] bg-[#0A0F22] p-2.5">
                <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">Permissions requested</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{meta.permissions}</p>
                <p className="mt-1 font-mono text-[10px] text-slate-600">{meta.scopes}</p>
              </div>

              <div className="mt-3 space-y-2">
                {list.map((a) => (
                  <AccountRow
                    key={a.id}
                    account={a}
                    busy={setStatus.isPending || remove.isPending}
                    onRetry={(account) => setStatus.mutate({ id: account.id, status: "Pending authorization" })}
                    onDisconnect={(account) => setStatus.mutate({ id: account.id, status: "Disconnected" })}
                    onRemove={(account) => remove.mutate(account.id)}
                  />
                ))}
                {!list.length && (
                  <p className="rounded-xl border border-dashed border-white/[0.1] px-3 py-5 text-center text-[11.5px] text-slate-500">
                    No {meta.title} channel yet. Connect one or create a test channel.
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.07] p-4">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <p className="text-[11.5px] leading-relaxed text-amber-100/85">
          Real uploads need the Google (YouTube Data API) and Meta (Instagram Graph API) app credentials stored on this
          workspace. Until they are added, live channels stay in Pending authorization and any live publish attempt is
          blocked with a clear error — test channels keep working.
        </p>
      </div>

      <p className="text-[11px] text-slate-600">
        Plan limit: {liveActive} of {limit ?? "∞"} connected channels used · {sandboxCount} test channel
        {sandboxCount === 1 ? "" : "s"} (not counted).
      </p>

      <ConnectAccountDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, FlaskConical, Instagram, Link2, Loader2, Youtube } from "lucide-react";
import { toast } from "sonner";
import { addConnectedAccount } from "@/lib/server-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PLATFORMS = [
  { id: "YouTube", label: "YouTube Shorts", icon: Youtube },
  { id: "Instagram", label: "Instagram Reels", icon: Instagram },
];

const MODES = [
  {
    id: "sandbox",
    icon: FlaskConical,
    title: "Test channel",
    description: "Create a sandbox channel and try scheduling, publishing and analytics right away.",
  },
  {
    id: "live",
    icon: Link2,
    title: "Real channel",
    description: "Connect the channel you actually publish to through the platform's own sign-in.",
  },
];

const STEPS = [
  "Sign in with the Google or Meta account that owns the channel.",
  "Approve the publishing and analytics permissions.",
  "Pick the channel to link, then come back here.",
];

export default function ConnectAccountDialog({ open, onOpenChange }) {
  const queryClient = useQueryClient();
  const [platform, setPlatform] = useState("YouTube");
  const [mode, setMode] = useState("sandbox");
  const [handle, setHandle] = useState("");
  const [channelName, setChannelName] = useState("");
  const [followers, setFollowers] = useState("0");

  const reset = () => {
    setHandle("");
    setChannelName("");
    setFollowers("0");
    setMode("sandbox");
    setPlatform("YouTube");
  };

  const add = useMutation({
    mutationFn: () =>
      addConnectedAccount({
        data: {
          platform,
          mode,
          handle: handle.trim(),
          channel_name: channelName.trim() || undefined,
          followers: mode === "sandbox" ? Number(followers) || 0 : undefined,
        },
      }),
    onSuccess: (account) => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast.success(
        mode === "sandbox"
          ? `Test channel @${account.handle} is ready to publish to`
          : `@${account.handle} added. Complete authorization to start publishing.`,
      );
      onOpenChange(false);
      reset();
    },
  });

  const sandbox = mode === "sandbox";
  const valid = handle.trim().replace(/^@/, "").length >= 2;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          add.reset();
          reset();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#0A0F22] text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Connect a channel</DialogTitle>
          <DialogDescription className="text-slate-400">
            Try the whole workflow on a test channel, or connect a real one with the platform's own sign-in.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="text-[12px] text-slate-300">Platform</Label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatform(p.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[12px] transition-colors",
                    platform === p.id
                      ? "border-brand/40 bg-brand/10 text-white"
                      : "border-white/[0.08] bg-white/[0.02] text-slate-300 hover:border-white/15",
                  )}
                >
                  <p.icon className="h-4 w-4 shrink-0" />
                  <span className="leading-tight">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-[12px] text-slate-300">How do you want to connect?</Label>
            <div className="mt-1.5 space-y-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition-colors",
                    mode === m.id
                      ? "border-brand/40 bg-brand/10"
                      : "border-white/[0.08] bg-white/[0.02] hover:border-white/15",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg",
                      mode === m.id ? "bg-brand/20 text-brand" : "bg-white/[0.05] text-slate-400",
                    )}
                  >
                    <m.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12px] font-medium text-white">{m.title}</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-400">{m.description}</span>
                  </span>
                  {mode === m.id && <Check className="ml-auto h-4 w-4 shrink-0 text-brand" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <Label className="text-[12px] text-slate-300">Handle</Label>
              <Input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder={platform === "YouTube" ? "@yourchannel" : "@yourbrand"}
                className="mt-1.5 border-white/10 bg-[#070B18] text-white placeholder:text-slate-600"
              />
            </div>
            <div>
              <Label className="text-[12px] text-slate-300">Channel name</Label>
              <Input
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder={sandbox ? "My Test Channel" : "Optional"}
                className="mt-1.5 border-white/10 bg-[#070B18] text-white placeholder:text-slate-600"
              />
            </div>
            {sandbox && (
              <div>
                <Label className="text-[12px] text-slate-300">Starting followers</Label>
                <Input
                  type="number"
                  min="0"
                  value={followers}
                  onChange={(e) => setFollowers(e.target.value)}
                  className="mt-1.5 border-white/10 bg-[#070B18] text-white"
                />
                <p className="mt-1 text-[10.5px] text-slate-500">
                  Only used to give your test channel a realistic starting point.
                </p>
              </div>
            )}
          </div>

          {sandbox ? (
            <p className="rounded-xl border border-violet-400/20 bg-violet-400/[0.07] px-3 py-2.5 text-[11px] leading-relaxed text-violet-100/85">
              Publishes to a test channel are simulated end to end so you can check the workflow. Nothing is uploaded to
              YouTube or Instagram, and test channels do not count toward your plan's connected accounts.
            </p>
          ) : (
            <div className="rounded-xl border border-white/[0.08] bg-[#070B18] p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">Connection steps</p>
              <ol className="mt-2 space-y-1.5">
                {STEPS.map((step, i) => (
                  <li key={step} className="flex gap-2 text-[11px] leading-relaxed text-slate-300">
                    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-white/[0.07] text-[9px] text-slate-300">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-2 border-t border-white/[0.06] pt-2 text-[10.5px] leading-relaxed text-amber-200/80">
                Real connections need the Google and Meta app credentials on this workspace. Until they are added the
                channel stays Pending authorization and nothing is uploaded.
              </p>
            </div>
          )}

          {add.isError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] text-rose-200">
              {add.error?.message}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-slate-300 hover:bg-white/[0.06]">
            Cancel
          </Button>
          <Button
            disabled={add.isPending || !valid}
            onClick={() => add.mutate()}
            className="btn-glow bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
          >
            {add.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {sandbox ? "Create test channel" : "Start authorization"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
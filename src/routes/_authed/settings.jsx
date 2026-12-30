import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, LogOut, Save, ShieldAlert, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { deleteAccount as deleteAccountRequest, deleteWorkspaceData, savePreferences } from "@/lib/server-fns";
import { workspaceQuery } from "@/lib/workspace";
import PageHeader from "@/components/app/PageHeader";
import CoverImageUpload from "@/components/settings/CoverImageUpload";
import SubscriptionCard from "@/components/settings/SubscriptionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/settings")({
  component: SettingsPage,
});

const LENGTHS = ["15", "30", "45", "60"];
const TONES = ["Educational", "Entertaining", "Storytelling", "Motivational", "Professional", "Conversational"];
const STYLES = ["Faceless documentary", "Kinetic typography", "Stock footage montage", "AI visuals", "Screen recording"];
const FREQUENCIES = ["Daily", "3x per week", "Weekly", "2x per month"];

function SettingsPage() {
  const { user, refresh, logout } = useAuth();
  const queryClient = useQueryClient();
  const { data: workspace } = useQuery(workspaceQuery);
  const prefs = workspace?.prefs;

  const [profile, setProfile] = useState({ full_name: "" });
  const [form, setForm] = useState({
    niche: "",
    audience: "",
    language: "English",
    video_length: "30",
    video_style: "Faceless documentary",
    tone: "Educational",
    posting_frequency: "3x per week",
    platforms: ["YouTube", "Instagram"],
    timezone: "UTC",
    brand_color: "#8B5CF6",
    watermark: true,
    auto_publish: false,
    daily_limit: 3,
    weekly_limit: 10,
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmAccount, setConfirmAccount] = useState(false);

  useEffect(() => {
    if (user) setProfile({ full_name: user.full_name || "" });
  }, [user?.id, user?.full_name]);

  useEffect(() => {
    if (prefs) {
      setForm((f) => ({
        ...f,
        niche: prefs.niche === "General" ? "" : prefs.niche || "",
        audience: prefs.audience || "",
        language: prefs.language || f.language,
        video_length: prefs.video_length || f.video_length,
        video_style: prefs.video_style || f.video_style,
        tone: prefs.tone || f.tone,
        posting_frequency: prefs.posting_frequency || f.posting_frequency,
        platforms: prefs.platforms?.length ? prefs.platforms : f.platforms,
        timezone: prefs.timezone || f.timezone,
        brand_color: prefs.brand_color || f.brand_color,
        watermark: prefs.watermark ?? f.watermark,
        auto_publish: prefs.auto_publish ?? f.auto_publish,
        daily_limit: prefs.daily_limit ?? f.daily_limit,
        weekly_limit: prefs.weekly_limit ?? f.weekly_limit,
      }));
    }
  }, [prefs?.id, prefs?.updated_date]);

  const saveProfile = useMutation({
    mutationFn: () => base44.auth.updateMe({ full_name: profile.full_name }),
    onSuccess: () => refresh(),
  });

  const savePrefs = useMutation({
    mutationFn: (payload) => savePreferences({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const wipe = useMutation({
    mutationFn: () => deleteWorkspaceData(),
    onSuccess: () => {
      queryClient.clear();
      logout();
    },
  });

  const eraseAccount = useMutation({
    mutationFn: () => deleteAccountRequest(),
    onSuccess: () => {
      queryClient.clear();
      logout();
    },
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const togglePlatform = (p) =>
    setForm((f) => ({ ...f, platforms: f.platforms.includes(p) ? f.platforms.filter((x) => x !== p) : [...f.platforms, p] }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Account and workspace"
        description="Your niche, tone and rhythm shape every trend search, idea and script. Publishing limits protect your accounts from over-posting."
      />

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 className="font-heading text-[14px] font-semibold text-white">Profile</h2>
        <div className="mt-3">
          <CoverImageUpload
            value={prefs?.cover_image_uri || ""}
            onChange={(uri) => savePrefs.mutate({ cover_image_uri: uri })}
          />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-[12px] text-slate-300">Full name</Label>
            <Input
              value={profile.full_name}
              onChange={(e) => setProfile({ full_name: e.target.value })}
              className="mt-1.5 border-white/10 bg-[#0A0F22] text-white"
            />
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Email</Label>
            <Input value={user?.email || ""} readOnly className="mt-1.5 border-white/10 bg-[#0A0F22] text-slate-500" />
          </div>
        </div>
        <Button
          size="sm"
          disabled={saveProfile.isPending}
          onClick={() => saveProfile.mutate()}
          className="mt-3 rounded-lg bg-white/[0.08] text-white hover:bg-white/[0.14]"
        >
          {saveProfile.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
          Save profile
        </Button>
      </section>

      <SubscriptionCard subscription={workspace?.subscription} owner={Boolean(workspace?.plan?.owner)} />

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 className="font-heading text-[14px] font-semibold text-white">Content preferences</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-[12px] text-slate-300">Niche</Label>
            <Input value={form.niche} onChange={(e) => set("niche", e.target.value)} className="mt-1.5 border-white/10 bg-[#0A0F22] text-white" />
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Audience</Label>
            <Input value={form.audience} onChange={(e) => set("audience", e.target.value)} className="mt-1.5 border-white/10 bg-[#0A0F22] text-white" />
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Language</Label>
            <Input value={form.language} onChange={(e) => set("language", e.target.value)} className="mt-1.5 border-white/10 bg-[#0A0F22] text-white" />
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Default length</Label>
            <Select value={form.video_length} onValueChange={(v) => set("video_length", v)}>
              <SelectTrigger className="mt-1.5 border-white/10 bg-[#0A0F22] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {LENGTHS.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l} seconds
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Video style</Label>
            <Select value={form.video_style} onValueChange={(v) => set("video_style", v)}>
              <SelectTrigger className="mt-1.5 border-white/10 bg-[#0A0F22] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {STYLES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Tone</Label>
            <Select value={form.tone} onValueChange={(v) => set("tone", v)}>
              <SelectTrigger className="mt-1.5 border-white/10 bg-[#0A0F22] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {TONES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Posting frequency</Label>
            <Select value={form.posting_frequency} onValueChange={(v) => set("posting_frequency", v)}>
              <SelectTrigger className="mt-1.5 border-white/10 bg-[#0A0F22] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                {FREQUENCIES.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Timezone</Label>
            <Input value={form.timezone} onChange={(e) => set("timezone", e.target.value)} className="mt-1.5 border-white/10 bg-[#0A0F22] text-white" />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {["YouTube", "Instagram"].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => togglePlatform(p)}
              className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
                form.platforms.includes(p) ? "border-brand/50 bg-brand/20 text-white" : "border-white/[0.09] text-slate-400"
              }`}
            >
              {p === "YouTube" ? "YouTube Shorts" : "Instagram Reels"}
            </button>
          ))}
          <label className="ml-2 inline-flex items-center gap-2 text-[11.5px] text-slate-400">
            Brand colour
            <input
              type="color"
              value={form.brand_color}
              onChange={(e) => set("brand_color", e.target.value)}
              className="h-7 w-9 cursor-pointer rounded border border-white/10 bg-transparent"
            />
          </label>
        </div>

        <Button
          size="sm"
          disabled={savePrefs.isPending}
          onClick={() => savePrefs.mutate(form)}
          className="mt-3 rounded-lg bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
        >
          {savePrefs.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
          Save preferences
        </Button>
        {savePrefs.isSuccess && <span className="ml-2 text-[11px] text-emerald-300">Saved</span>}
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 className="font-heading text-[14px] font-semibold text-white">Publishing limits</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <Label className="text-[12px] text-slate-300">Daily limit</Label>
            <Input
              type="number"
              min="0"
              max="50"
              value={form.daily_limit}
              onChange={(e) => set("daily_limit", Number(e.target.value))}
              className="mt-1.5 border-white/10 bg-[#0A0F22] text-white"
            />
          </div>
          <div>
            <Label className="text-[12px] text-slate-300">Weekly limit</Label>
            <Input
              type="number"
              min="0"
              max="200"
              value={form.weekly_limit}
              onChange={(e) => set("weekly_limit", Number(e.target.value))}
              className="mt-1.5 border-white/10 bg-[#0A0F22] text-white"
            />
          </div>
          <div className="flex items-end">
            <div className="flex w-full items-center justify-between rounded-lg border border-white/[0.07] px-3 py-2.5">
              <div>
                <p className="text-[12px] text-white">Automatic publishing</p>
                <p className="text-[10.5px] text-slate-500">Only for approved, scheduled posts</p>
              </div>
              <Switch checked={form.auto_publish} onCheckedChange={(v) => set("auto_publish", v)} />
            </div>
          </div>
        </div>
        <Button
          size="sm"
          disabled={savePrefs.isPending}
          onClick={() => savePrefs.mutate({ daily_limit: form.daily_limit, weekly_limit: form.weekly_limit, auto_publish: form.auto_publish, timezone: form.timezone })}
          className="mt-3 rounded-lg bg-white/[0.08] text-white hover:bg-white/[0.14]"
        >
          Save publishing settings
        </Button>
      </section>

      <section className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.04] p-5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-rose-300" />
          <h2 className="font-heading text-[14px] font-semibold text-white">Danger zone</h2>
        </div>
        <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-slate-400">
          Deleting your content removes your trends, ideas, scripts, videos, scenes, publishing jobs, analytics and
          connected-account records but keeps your account and plan. Deleting your account removes all of that and closes
          the account itself. Neither can be undone.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => logout()}
            className="min-h-11 rounded-lg border-white/15 bg-transparent text-white hover:bg-white/[0.06]"
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sign out
          </Button>
          <Button
            size="sm"
            onClick={() => setConfirmDelete(true)}
            className="min-h-11 rounded-lg bg-rose-500/15 text-[12px] text-rose-200 hover:bg-rose-500/25"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete my content
          </Button>
          <Button
            size="sm"
            onClick={() => setConfirmAccount(true)}
            className="min-h-11 rounded-lg bg-rose-500 text-[12px] text-white hover:bg-rose-500/90"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete my account
          </Button>
        </div>
      </section>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="border-white/10 bg-[#0A0F22] text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Delete all workspace content?</DialogTitle>
            <DialogDescription className="text-[12px] leading-relaxed text-slate-400">
              Every trend, idea, script, video, scene, job and analytics row is permanently removed and you are signed out.
              Your account and plan stay active.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)} className="text-slate-300 hover:bg-white/[0.06]">
              Cancel
            </Button>
            <Button
              disabled={wipe.isPending}
              onClick={() => wipe.mutate()}
              className="bg-rose-500 text-white hover:bg-rose-500/90"
            >
              {wipe.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Delete everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmAccount} onOpenChange={setConfirmAccount}>
        <AlertDialogContent className="border-white/10 bg-[#0A0F22] text-white sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading">Delete your account?</AlertDialogTitle>
            <AlertDialogDescription className="text-[12px] leading-relaxed text-slate-400">
              Your account is erased along with every trend, idea, script, video, scene, publishing job, analytics row and
              connected channel, and you are signed out. Your plan is cancelled with it. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {eraseAccount.isError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
              {eraseAccount.error?.message || "This account could not be deleted. Contact support if it keeps failing."}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-slate-300 hover:bg-white/[0.06]">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={eraseAccount.isPending}
              onClick={(event) => {
                event.preventDefault();
                eraseAccount.mutate();
              }}
              className="bg-rose-500 text-white hover:bg-rose-500/90"
            >
              {eraseAccount.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Delete my account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
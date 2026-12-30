import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, Loader2, Sparkles } from "lucide-react";
import { requireSignedIn } from "@/components/auth/AuthGate";
import Logo from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { savePreferences } from "@/lib/server-fns";
import { workspaceQuery } from "@/lib/workspace";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/onboarding")({
  ssr: false,
  beforeLoad: requireSignedIn,
  component: OnboardingPage,
});

const NICHES = [
  "Technology",
  "Personal finance",
  "Business",
  "Fitness",
  "Motivation",
  "Education",
  "Travel",
  "History",
  "Entertainment",
  "Interesting facts",
];
const LENGTHS = ["15", "30", "45", "60"];
const STYLES = ["Faceless documentary", "Kinetic typography", "Stock footage montage", "AI visuals", "Screen recording"];
const TONES = ["Educational", "Entertaining", "Storytelling", "Motivational", "Professional", "Conversational"];
const FREQUENCIES = ["Daily", "3x per week", "Weekly", "2x per month"];
const LANGUAGES = ["English", "Spanish", "French", "German", "Portuguese", "Hindi", "Arabic"];
const VOICES = [
  { id: "river", label: "River", desc: "Calm, neutral" },
  { id: "honey", label: "Honey", desc: "Warm, soft" },
  { id: "sunny", label: "Sunny", desc: "Bright, upbeat" },
  { id: "storm", label: "Storm", desc: "Formal, authoritative" },
  { id: "spark", label: "Spark", desc: "Energetic, quick" },
];

function Chip({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-2 text-[12.5px] transition-colors",
        active
          ? "border-brand/50 bg-brand/20 text-white"
          : "border-white/[0.09] bg-white/[0.02] text-slate-300 hover:border-white/20 hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <Label className="text-[12px] font-medium text-slate-300">{label}</Label>
      {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function OnboardingPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data } = useQuery(workspaceQuery);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    niche: "",
    audience: "",
    language: "English",
    video_length: "30",
    video_style: "Faceless documentary",
    voiceover: "AI narration",
    voice: "river",
    tone: "Educational",
    posting_frequency: "3x per week",
    platforms: ["YouTube", "Instagram"],
    timezone: "UTC",
    brand_color: "#8B5CF6",
    watermark: true,
  });

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    setForm((f) => ({ ...f, timezone: tz }));
  }, []);

  useEffect(() => {
    const p = data?.prefs;
    if (p) {
      setForm((f) => ({
        ...f,
        niche: p.niche && p.niche !== "General" ? p.niche : f.niche,
        audience: p.audience || f.audience,
        language: p.language || f.language,
        video_length: p.video_length || f.video_length,
        video_style: p.video_style || f.video_style,
        voiceover: p.voiceover || f.voiceover,
        voice: p.voice || f.voice,
        tone: p.tone || f.tone,
        posting_frequency: p.posting_frequency || f.posting_frequency,
        platforms: p.platforms?.length ? p.platforms : f.platforms,
        brand_color: p.brand_color || f.brand_color,
        watermark: p.watermark ?? f.watermark,
      }));
    }
  }, [data?.prefs]);

  const save = useMutation({
    mutationFn: () => savePreferences({ data: { ...form, onboarding_complete: true } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      navigate({ to: "/dashboard" });
    },
  });

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const togglePlatform = (p) =>
    setForm((f) => ({
      ...f,
      platforms: f.platforms.includes(p) ? f.platforms.filter((x) => x !== p) : [...f.platforms, p],
    }));

  const canContinue = step === 1 ? form.niche.trim().length > 1 : true;

  return (
    <div className="min-h-screen bg-[#070B18]">
      <div className="mx-auto grid min-h-screen max-w-5xl gap-8 px-5 py-10 lg:grid-cols-[260px_1fr] lg:gap-14 lg:py-16">
        <aside>
          <button
            type="button"
            onClick={() => router.history.back()}
            className="mb-5 inline-flex min-h-11 items-center gap-1.5 rounded-lg pr-3 text-[13px] font-medium text-slate-400 transition-colors hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
          <Logo />
          <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.16em] text-brand">Setup</p>
          <h1 className="mt-2 font-heading text-2xl font-semibold text-white">Let's tune your AI content engine.</h1>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-400">
            Three quick steps. Everything here can be changed later in Settings.
          </p>

          <ol className="mt-8 space-y-3">
            {[
              { n: 1, label: "Niche & audience" },
              { n: 2, label: "Format & voice" },
              { n: 3, label: "Rhythm & platforms" },
            ].map((s) => (
              <li key={s.n} className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid h-7 w-7 place-items-center rounded-full border text-[11px] font-semibold",
                    step > s.n
                      ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                      : step === s.n
                        ? "border-brand/50 bg-brand/20 text-white"
                        : "border-white/10 text-slate-500",
                  )}
                >
                  {step > s.n ? <Check className="h-3.5 w-3.5" /> : s.n}
                </span>
                <span className={cn("text-[12.5px]", step >= s.n ? "text-slate-200" : "text-slate-500")}>{s.label}</span>
              </li>
            ))}
          </ol>
        </aside>

        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 sm:p-7">
          {step === 1 && (
            <div className="space-y-6">
              <Field label="What is your channel about?" hint="Pick a starting niche or type your own.">
                <div className="flex flex-wrap gap-2">
                  {NICHES.map((n) => (
                    <Chip key={n} active={form.niche === n} onClick={() => set("niche", n)}>
                      {n}
                    </Chip>
                  ))}
                </div>
                <Input
                  value={form.niche}
                  onChange={(e) => set("niche", e.target.value)}
                  placeholder="Or write your niche, e.g. AI tools for freelancers"
                  className="mt-3 border-white/10 bg-[#0A0F22] text-white placeholder:text-slate-600"
                />
              </Field>

              <Field label="Who are you talking to?" hint="One sentence about your viewer helps the AI write better hooks.">
                <Input
                  value={form.audience}
                  onChange={(e) => set("audience", e.target.value)}
                  placeholder="e.g. First-time freelancers who want to use AI without feeling technical"
                  className="border-white/10 bg-[#0A0F22] text-white placeholder:text-slate-600"
                />
              </Field>

              <Field label="Preferred language">
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map((l) => (
                    <Chip key={l} active={form.language === l} onClick={() => set("language", l)}>
                      {l}
                    </Chip>
                  ))}
                </div>
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <Field label="Preferred video length">
                <div className="flex flex-wrap gap-2">
                  {LENGTHS.map((l) => (
                    <Chip key={l} active={form.video_length === l} onClick={() => set("video_length", l)}>
                      {l} seconds
                    </Chip>
                  ))}
                </div>
              </Field>

              <Field label="Video style">
                <div className="flex flex-wrap gap-2">
                  {STYLES.map((s) => (
                    <Chip key={s} active={form.video_style === s} onClick={() => set("video_style", s)}>
                      {s}
                    </Chip>
                  ))}
                </div>
              </Field>

              <Field label="Voiceover">
                <div className="flex flex-wrap gap-2">
                  {["AI narration", "No voiceover"].map((v) => (
                    <Chip key={v} active={form.voiceover === v} onClick={() => set("voiceover", v)}>
                      {v}
                    </Chip>
                  ))}
                </div>
                {form.voiceover === "AI narration" && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {VOICES.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => set("voice", v.id)}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-left transition-colors",
                          form.voice === v.id
                            ? "border-brand/50 bg-brand/15"
                            : "border-white/[0.08] bg-white/[0.02] hover:border-white/20",
                        )}
                      >
                        <p className="text-[12.5px] font-medium text-white">{v.label}</p>
                        <p className="text-[11px] text-slate-400">{v.desc}</p>
                      </button>
                    ))}
                  </div>
                )}
              </Field>

              <Field label="Content tone">
                <div className="flex flex-wrap gap-2">
                  {TONES.map((t) => (
                    <Chip key={t} active={form.tone === t} onClick={() => set("tone", t)}>
                      {t}
                    </Chip>
                  ))}
                </div>
              </Field>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <Field label="Posting frequency" hint="Used to plan your calendar, never to auto-publish without approval.">
                <div className="flex flex-wrap gap-2">
                  {FREQUENCIES.map((f) => (
                    <Chip key={f} active={form.posting_frequency === f} onClick={() => set("posting_frequency", f)}>
                      {f}
                    </Chip>
                  ))}
                </div>
              </Field>

              <Field label="Preferred platforms">
                <div className="flex flex-wrap gap-2">
                  {["YouTube", "Instagram"].map((p) => (
                    <Chip key={p} active={form.platforms.includes(p)} onClick={() => togglePlatform(p)}>
                      {p === "YouTube" ? "YouTube Shorts" : "Instagram Reels"}
                    </Chip>
                  ))}
                </div>
              </Field>

              <Field label="Brand colour" hint="Used on subtitles, progress bars and watermarks.">
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={form.brand_color}
                    onChange={(e) => set("brand_color", e.target.value)}
                    className="h-10 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent"
                  />
                  <span className="text-[12px] text-slate-400">{form.brand_color}</span>
                </div>
              </Field>

              <Field label="Timezone">
                <Input
                  value={form.timezone}
                  onChange={(e) => set("timezone", e.target.value)}
                  className="border-white/10 bg-[#0A0F22] text-white"
                />
              </Field>

              <div className="rounded-xl border border-brand/20 bg-brand/[0.08] p-3.5">
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-white">
                  <Sparkles className="h-3.5 w-3.5 text-brand" /> You're on the Free plan
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-400">
                  5 trend searches, 3 ideas and 1 video per month. Upgrade anytime from Billing.
                </p>
              </div>
            </div>
          )}

          {save.isError && (
            <p className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
              {save.error?.message || "Could not save your preferences. Please try again."}
            </p>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-white/[0.06] pt-5">
            <Button
              type="button"
              variant="ghost"
              onClick={() => (step === 1 ? navigate({ to: "/dashboard" }) : setStep(step - 1))}
              className="text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              {step === 1 ? "Skip for now" : "Back"}
            </Button>

            {step < 3 ? (
              <Button
                type="button"
                disabled={!canContinue}
                onClick={() => setStep(step + 1)}
                className="rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
              >
                Continue <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={save.isPending || !form.niche.trim()}
                onClick={() => save.mutate()}
                className="btn-glow rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
              >
                {save.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
                Finish setup
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
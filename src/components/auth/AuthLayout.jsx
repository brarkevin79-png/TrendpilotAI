// Full-screen card shared by the auth pages; it sets its own color tokens so it stays readable under any theme.
import { Clapperboard, TrendingUp, Wand2 } from "lucide-react";
import Logo from "@/components/brand/Logo";

const HIGHLIGHTS = [
  { icon: TrendingUp, title: "Find what's trending", copy: "Live topics scored for your niche." },
  { icon: Wand2, title: "Scripts and visuals in seconds", copy: "Storyboard, narration and captions." },
  { icon: Clapperboard, title: "Publish on a schedule", copy: "Reels and Shorts from one calendar." },
];

export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-foreground">
      <div className="pointer-events-none absolute -left-28 -top-20 h-80 w-80 animate-drift rounded-full bg-primary/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 animate-drift rounded-full bg-brand2/20 blur-[130px]" />

      <div className="relative grid w-full max-w-5xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="hidden lg:block">
          <Logo />
          <h2 className="mt-9 max-w-sm text-[2.6rem] font-semibold leading-[1.1] tracking-tight text-foreground">
            Your next video is <span className="text-gradient">already trending</span>.
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
            TrendPilot turns today's conversations into scripts, visuals and scheduled posts while you get on with
            your day.
          </p>
          <ul className="mt-9 space-y-3">
            {HIGHLIGHTS.map(({ icon: ItemIcon, title: itemTitle, copy }) => (
              <li key={itemTitle} className="flex items-start gap-3 rounded-2xl border border-border bg-card/60 p-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                  <ItemIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-foreground">{itemTitle}</p>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">{copy}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex justify-center lg:hidden">
            <Logo />
          </div>
          <div className="mb-7 text-center">
            <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/30">
              <Icon className="h-7 w-7 text-primary-foreground" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl shadow-black/40 sm:p-8">
            {children}
          </div>
          {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
        </div>
      </div>
    </div>
  );
}
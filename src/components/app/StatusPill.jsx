import { cn } from "@/lib/utils";

export const scoreTone = (score) => {
  if (score >= 80) return "text-emerald-300";
  if (score >= 60) return "text-brand2";
  if (score >= 40) return "text-amber-300";
  return "text-slate-400";
};

const STATUS_STYLES = {
  Draft: "bg-white/[0.06] text-slate-300 border-white/10",
  New: "bg-sky-400/10 text-sky-300 border-sky-400/20",
  Saved: "bg-brand/15 text-brand border-brand/25",
  Used: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  Archived: "bg-white/[0.05] text-slate-400 border-white/10",
  Approved: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  Storyboard: "bg-sky-400/10 text-sky-300 border-sky-400/20",
  "Assets ready": "bg-amber-400/10 text-amber-300 border-amber-400/20",
  Ready: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  Failed: "bg-rose-500/10 text-rose-300 border-rose-500/25",
  "Awaiting approval": "bg-amber-400/10 text-amber-300 border-amber-400/20",
  Scheduled: "bg-sky-400/10 text-sky-300 border-sky-400/20",
  Processing: "bg-brand/15 text-brand border-brand/25",
  Published: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  Paused: "bg-white/[0.06] text-slate-300 border-white/10",
  Cancelled: "bg-white/[0.05] text-slate-500 border-white/10",
  Connected: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  "Pending authorization": "bg-amber-400/10 text-amber-300 border-amber-400/20",
  "Needs re-auth": "bg-amber-400/10 text-amber-300 border-amber-400/20",
  Error: "bg-rose-500/10 text-rose-300 border-rose-500/25",
  Disconnected: "bg-white/[0.05] text-slate-500 border-white/10",
  Measured: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  Estimated: "bg-amber-400/10 text-amber-300 border-amber-400/20",
  Mixed: "bg-sky-400/10 text-sky-300 border-sky-400/20",
  Rising: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  Steady: "bg-sky-400/10 text-sky-300 border-sky-400/20",
  Declining: "bg-rose-500/10 text-rose-300 border-rose-500/25",
  Low: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  Medium: "bg-amber-400/10 text-amber-300 border-amber-400/20",
  High: "bg-rose-500/10 text-rose-300 border-rose-500/25",
  active: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  trialing: "bg-sky-400/10 text-sky-300 border-sky-400/20",
  past_due: "bg-rose-500/10 text-rose-300 border-rose-500/25",
  canceled: "bg-white/[0.05] text-slate-500 border-white/10",
};

export default function StatusPill({ value, className }) {
  if (!value) return null;
  const style = STATUS_STYLES[value] || "bg-white/[0.06] text-slate-300 border-white/10";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[12px] font-medium",
        style,
        className,
      )}
    >
      {value}
    </span>
  );
}

export const formatNumber = (n) => {
  const value = Number(n) || 0;
  if (Math.abs(value) >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return String(value);
};

export const formatDateTime = (iso, timeZone = "UTC") => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });
};

export const formatDate = (iso, timeZone = "UTC") => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone });
};

export const relativeTime = (iso) => {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};
import { cn } from "@/lib/utils";

export default function StatCard({ label, value, hint, icon: Icon, accent = "brand", className }) {
  const accents = {
    brand: "from-brand/25 to-brand/5 text-brand",
    blue: "from-sky-400/25 to-sky-400/5 text-sky-300",
    green: "from-emerald-400/25 to-emerald-400/5 text-emerald-300",
    amber: "from-amber-400/25 to-amber-400/5 text-amber-300",
  };
  return (
    <div className={cn("card-hover rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">{label}</p>
        {Icon && (
          <span className={cn("grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br", accents[accent])}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-2 font-heading text-2xl font-semibold text-white">{value}</p>
      {hint && <p className="mt-1 text-[11.5px] leading-snug text-slate-500">{hint}</p>}
    </div>
  );
}
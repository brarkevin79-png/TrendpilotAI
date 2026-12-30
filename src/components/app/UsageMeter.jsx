export default function UsageMeter({ label, used = 0, limit, hint }) {
  const unlimited = limit === null || limit === undefined;
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  const tone = pct >= 100 ? "from-rose-500 to-rose-400" : pct >= 75 ? "from-amber-400 to-amber-300" : "from-brand to-brand2";
  return (
    <div>
      <div className="flex items-center justify-between text-[11.5px]">
        <span className="text-slate-400">{label}</span>
        <span className="font-medium text-slate-300">
          {used}
          {unlimited ? "" : ` / ${limit}`}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${tone} transition-all`}
          style={{ width: unlimited ? "100%" : `${pct}%` }}
        />
      </div>
      {hint && <p className="mt-1 text-[10.5px] text-slate-600">{hint}</p>}
    </div>
  );
}
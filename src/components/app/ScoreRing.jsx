import { cn } from "@/lib/utils";

export default function ScoreRing({ value = 0, size = 44, label = true }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 36 36" className="-rotate-90" style={{ width: size, height: size }}>
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="3" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke="url(#scoreRing)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`}
        />
        <defs>
          <linearGradient id="scoreRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
      </svg>
      {label && (
        <span className={cn("absolute inset-0 grid place-items-center text-[11px] font-semibold text-white")}>{v}</span>
      )}
    </div>
  );
}
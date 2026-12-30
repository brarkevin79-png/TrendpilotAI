import { cn } from "@/lib/utils";

export function LogoMark({ className }) {
  return (
    <span
      className={cn(
        "relative grid place-items-center rounded-[13px] bg-gradient-to-br from-[#FB923C] via-[#F97316] to-[#FBBF24] shadow-[0_8px_24px_-10px_rgba(249,115,22,0.9)]",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none">
        <path d="M4 17.2 10.1 11l3.1 3.1L20 7.3" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15.1 7.3H20V12" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6.4 19.6v-4.6l4 2.3-4 2.3Z" fill="white" fillOpacity="0.92" />
      </svg>
    </span>
  );
}

export default function Logo({ className, showWordmark = true, size = "md" }) {
  const dims = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const text = size === "sm" ? "text-[15px]" : size === "lg" ? "text-xl" : "text-[17px]";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={dims} />
      {showWordmark && (
        <span className={cn("font-heading font-semibold tracking-tight text-white", text)}>
          TrendPilot<span className="text-brand"> AI</span>
        </span>
      )}
    </span>
  );
}
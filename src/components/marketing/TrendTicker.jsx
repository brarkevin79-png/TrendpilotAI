const TOPICS = [
  "Ancient Rome in 60 seconds",
  "AI tools everyone is testing",
  "Money habits that actually work",
  "Space discoveries this week",
  "History's greatest comebacks",
  "Micro-habits for deep focus",
  "Ocean mysteries",
  "Psychology of everyday choices",
  "Stoicism for busy people",
  "Why cities keep growing",
];

export default function TrendTicker() {
  const row = [...TOPICS, ...TOPICS];
  return (
    <div className="marquee-wrap relative mt-10 overflow-hidden marquee-mask">
      <div className="flex w-max items-center gap-2.5 animate-marquee">
        {row.map((topic, i) => (
          <span
            key={`${topic}-${i}`}
            className="flex shrink-0 items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-[11.5px] text-slate-300"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand/80" />
            {topic}
          </span>
        ))}
      </div>
    </div>
  );
}
import { useState } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DURATION_OPTIONS, isLongForm } from "@/components/studio/durations";

const TYPES = [
  { id: "Life story", hint: "A person's rise, turning points and legacy" },
  { id: "History", hint: "An event, era or figure, fact-checked" },
  { id: "News", hint: "What is being reported right now" },
  { id: "Explainer", hint: "How something works and why it matters" },
];

const EXAMPLES = ["Life story of Steve Jobs", "The Chernobyl disaster", "Biggest AI news this week", "How the Roman Empire fell"];

export default function ResearchForm({ pending, defaultDuration, onSubmit }) {
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("Life story");
  const [duration, setDuration] = useState(defaultDuration || "60");

  const submit = (event) => {
    event.preventDefault();
    if (topic.trim().length < 3 || pending) return;
    onSubmit({ topic: topic.trim(), topicType: type, duration: Number(duration) });
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5">
      <Label className="text-[12px] text-slate-300">What should we research?</Label>
      <Input
        value={topic}
        onChange={(event) => setTopic(event.target.value)}
        placeholder="e.g. Life story of Michael Jordan"
        className="mt-1.5 min-h-11 border-white/10 bg-[#0A0F22] text-white placeholder:text-slate-600"
      />

      <div className="mt-2 flex flex-wrap gap-1.5">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setTopic(example)}
            className="rounded-full border border-white/[0.08] px-2.5 py-1.5 text-[12px] text-slate-400 transition-colors hover:border-brand/40 hover:text-white"
          >
            {example}
          </button>
        ))}
      </div>

      <p className="mt-4 text-[12px] text-slate-300">Kind of topic</p>
      <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
        {TYPES.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setType(option.id)}
            className={`min-h-11 rounded-xl border px-3 py-2 text-left transition-colors ${
              type === option.id
                ? "border-brand/50 bg-brand/10"
                : "border-white/[0.08] bg-white/[0.02] hover:border-white/20"
            }`}
          >
            <span className={`block text-[13px] font-semibold ${type === option.id ? "text-white" : "text-slate-300"}`}>
              {option.id}
            </span>
            <span className="mt-0.5 block text-[12px] leading-snug text-slate-500">{option.hint}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <Label className="text-[12px] text-slate-300">Video length</Label>
          <Select value={duration} onValueChange={setDuration}>
            <SelectTrigger className="mt-1.5 min-h-11 border-white/10 bg-[#0A0F22] text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
              {DURATION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="submit"
          disabled={pending || topic.trim().length < 3}
          className="btn-glow min-h-11 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
        >
          {pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Search className="mr-1.5 h-4 w-4" />}
          {pending ? "Researching…" : "Research & write content"}
        </Button>
      </div>

      {isLongForm(duration) && (
        <p className="mt-3 rounded-lg border border-brand/20 bg-brand/[0.07] px-3 py-2 text-[12px] leading-relaxed text-brand">
          Long-form: the brief gets a fuller timeline and the script is written in sections.
        </p>
      )}

      {pending && (
        <div className="mt-3 rounded-xl border border-brand/20 bg-brand/[0.06] p-4">
          <p className="flex items-center gap-2 text-[13px] font-medium text-white">
            <Sparkles className="h-4 w-4 animate-pulse text-brand" /> Researching "{topic.trim()}"
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-slate-400">
            Searching live sources, checking the facts, then writing the script from what holds up. This usually takes
            30–90 seconds.
          </p>
        </div>
      )}
    </form>
  );
}
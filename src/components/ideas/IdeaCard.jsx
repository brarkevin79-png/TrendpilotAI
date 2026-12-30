import { Clapperboard, Loader2, Pencil, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ScoreRing from "@/components/app/ScoreRing";
import StatusPill from "@/components/app/StatusPill";

export default function IdeaCard({ idea, onCreateVideo, onEdit, onDelete, onSave, creating }) {
  return (
    <article className="flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <div className="flex items-start gap-3">
        <ScoreRing value={idea.score} size={44} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[13.5px] font-semibold leading-snug text-white">{idea.title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <StatusPill value={idea.status} />
            {idea.suggested_length && (
              <span className="rounded-full border border-white/10 px-2 py-1 text-[11.5px] text-slate-400">
                {idea.suggested_length}
              </span>
            )}
            {idea.format && <span className="truncate text-[11.5px] text-slate-500">{idea.format}</span>}
          </div>
        </div>
      </div>

      <p className="selectable-text mt-3 rounded-lg border-l-2 border-brand/50 bg-brand/[0.06] px-3 py-2 text-[12.5px] italic leading-relaxed text-slate-200">
        “{idea.hook}”
      </p>
      <p className="selectable-text mt-2.5 text-[12.5px] leading-relaxed text-slate-400">{idea.concept}</p>

      <div className="mt-3 space-y-1 text-[12px]">
        <p className="text-slate-500">
          <span className="text-slate-400">Why:</span> {idea.reason}
        </p>
        {idea.trend_sources?.length > 0 && (
          <p className="text-slate-500">
            <span className="text-slate-400">Trends:</span> {idea.trend_sources.join(" · ")}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-3">
        <Button
          type="button"
          size="sm"
          disabled={creating}
          onClick={() => onCreateVideo(idea)}
          className="rounded-lg bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-medium"
        >
          {creating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Clapperboard className="mr-1.5 h-3.5 w-3.5" />}
          {creating ? "Building…" : "Create video"}
        </Button>
        {idea.status !== "Saved" && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onSave(idea)} className="rounded-lg text-slate-300 hover:bg-white/[0.06]">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Save
          </Button>
        )}
        <button
          type="button"
          onClick={() => onEdit(idea)}
          className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-white"
          aria-label="Edit idea"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(idea.id)}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
          aria-label="Delete idea"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
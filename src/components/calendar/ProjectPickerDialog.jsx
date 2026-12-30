import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/components/studio/durations";

export default function ProjectPickerDialog({ open, onOpenChange, projects, onPick }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#0A0F22] text-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">Schedule a video</DialogTitle>
          <DialogDescription className="text-slate-400">
            Pick a generated video, then choose its platforms and time slot.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {!projects.length && (
            <div className="rounded-xl border border-dashed border-white/[0.1] px-4 py-8 text-center">
              <p className="text-[12.5px] text-slate-400">No videos are ready yet.</p>
              <Button asChild size="sm" className="mt-3 rounded-lg bg-brand text-[#0B1020] hover:bg-brand/90">
                <Link to="/studio">Open the studio</Link>
              </Button>
            </div>
          )}
          {projects.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium text-white">{p.title}</p>
                <p className="text-[12px] sm:text-[10.5px] text-slate-500">
                  {p.status} · {formatDuration(p.duration)} · {p.aspect_ratio}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => onPick(p)}
                className="h-7 rounded-md bg-brand px-2 text-[12px] sm:text-[10.5px] font-semibold text-[#0B1020] hover:bg-brand/90 max-sm:min-h-11"
              >
                <Plus className="mr-1 h-3 w-3" /> Schedule
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
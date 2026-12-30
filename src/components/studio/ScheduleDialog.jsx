import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Loader2 } from "lucide-react";
import { createJob } from "@/lib/publish-fns";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const defaultSlot = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(18, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function ScheduleDialog({ project, open, onOpenChange }) {
  const queryClient = useQueryClient();
  const [platforms, setPlatforms] = useState(["YouTube", "Instagram"]);
  const [when, setWhen] = useState(defaultSlot());
  const [caption, setCaption] = useState("");
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("Awaiting approval");

  useEffect(() => {
    if (project && open) {
      setCaption([project.caption, project.hashtags].filter(Boolean).join("\n\n"));
      setTitle(project.title || "");
      setWhen(defaultSlot());
    }
  }, [project, open]);

  const togglePlatform = (p) =>
    setPlatforms((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));

  const create = useMutation({
    mutationFn: () =>
      createJob({
        data: {
          projectId: project.id,
          project_title: project.title,
          platforms,
          scheduled_at: new Date(when).toISOString(),
          caption,
          youtube_title: title,
          status,
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onOpenChange(false);
    },
  });

  if (!project) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#0A0F22] text-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">Schedule publishing</DialogTitle>
          <DialogDescription className="text-slate-400">
            Nothing goes live without your approval. You can pause or cancel any job from the calendar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="text-[12px] text-slate-300">Platforms</Label>
            <div className="mt-1.5 flex gap-2">
              {["YouTube", "Instagram"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
                    platforms.includes(p)
                      ? "border-brand/50 bg-brand/20 text-white"
                      : "border-white/[0.09] text-slate-400 hover:text-white"
                  }`}
                >
                  {p === "YouTube" ? "YouTube Shorts" : "Instagram Reels"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-[12px] text-slate-300">Date and time</Label>
            <Input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              className="mt-1.5 border-white/10 bg-[#070B18] text-white [color-scheme:dark]"
            />
          </div>

          <div>
            <Label className="text-[12px] text-slate-300">YouTube title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 border-white/10 bg-[#070B18] text-white"
            />
          </div>

          <div>
            <Label className="text-[12px] text-slate-300">Caption and hashtags</Label>
            <Textarea
              rows={5}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="mt-1.5 border-white/10 bg-[#070B18] text-white"
            />
          </div>

          <div>
            <Label className="text-[12px] text-slate-300">Queue status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="mt-1.5 border-white/10 bg-[#070B18] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0A0F22] text-white">
                <SelectItem value="Awaiting approval">Awaiting approval</SelectItem>
                <SelectItem value="Scheduled">Scheduled (approved)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {create.isError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] text-rose-200">
              {create.error?.message || "Could not schedule this post."}
            </p>
          )}
        </div>

        <DialogFooter className="mt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-slate-300 hover:bg-white/[0.06]">
            Cancel
          </Button>
          <Button
            disabled={create.isPending || !platforms.length}
            onClick={() => create.mutate()}
            className="bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
          >
            {create.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <CalendarClock className="mr-1.5 h-4 w-4" />}
            Add to queue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
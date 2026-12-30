import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const EMPTY = { title: "", hook: "", concept: "", audience: "", suggested_length: "30s", format: "", reason: "" };

export default function IdeaEditDialog({ idea, open, onOpenChange, onSave, saving }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (idea) {
      setForm({
        title: idea.title || "",
        hook: idea.hook || "",
        concept: idea.concept || "",
        audience: idea.audience || "",
        suggested_length: idea.suggested_length || "30s",
        format: idea.format || "",
        reason: idea.reason || "",
      });
    }
  }, [idea]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#0A0F22] text-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">Edit idea</DialogTitle>
          <DialogDescription className="text-slate-400">
            Changes are saved to your idea library and used when you generate the script.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {[
            { key: "title", label: "Title" },
            { key: "hook", label: "Opening hook" },
            { key: "audience", label: "Target audience" },
            { key: "suggested_length", label: "Suggested length" },
            { key: "format", label: "Format" },
          ].map((f) => (
            <div key={f.key}>
              <Label className="text-[12px] text-slate-300">{f.label}</Label>
              <Input
                value={form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                className="mt-1.5 border-white/10 bg-[#070B18] text-white"
              />
            </div>
          ))}
          {[
            { key: "concept", label: "Concept", rows: 3 },
            { key: "reason", label: "Why this will perform", rows: 2 },
          ].map((f) => (
            <div key={f.key}>
              <Label className="text-[12px] text-slate-300">{f.label}</Label>
              <Textarea
                rows={f.rows}
                value={form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                className="mt-1.5 border-white/10 bg-[#070B18] text-white"
              />
            </div>
          ))}
        </div>

        <DialogFooter className="mt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-slate-300 hover:bg-white/[0.06]">
            Cancel
          </Button>
          <Button
            disabled={saving || !form.title.trim()}
            onClick={() => onSave({ id: idea.id, ...form })}
            className="bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
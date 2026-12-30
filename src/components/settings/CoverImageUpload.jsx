import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";

export default function CoverImageUpload({ value, onChange }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // The cover is stored privately, so the preview uses a short-lived signed link.
  useEffect(() => {
    let active = true;
    if (!value) {
      setPreview("");
      return () => {
        active = false;
      };
    }
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: value, expires_in: 3600 })
      .then(({ signed_url }) => {
        if (active) setPreview(signed_url);
      })
      .catch(() => {
        if (active) setPreview("");
      });
    return () => {
      active = false;
    };
  }, [value]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Keep the image under 8 MB.");
      return;
    }

    setError("");
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      onChange(file_uri);
    } catch (e) {
      setError(e?.message || "Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <p className="text-[12px] text-slate-300">Cover image</p>
      <div className="mt-1.5 overflow-hidden rounded-xl border border-white/10 bg-[#0A0F22]">
        {preview ? (
          <Image src={preview} alt="Profile cover" className="h-32 w-full sm:h-40" fittingType="fill" />
        ) : (
          <div className="flex h-32 w-full flex-col items-center justify-center gap-1 text-slate-500 sm:h-40">
            <ImagePlus className="h-5 w-5" />
            <p className="text-[11px]">{value ? "Preparing preview…" : "No cover image yet"}</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] p-2.5">
          <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
          <Button
            size="sm"
            variant="outline"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="rounded-lg border-white/15 bg-transparent text-white hover:bg-white/[0.06]"
          >
            {uploading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="mr-1.5 h-3.5 w-3.5" />}
            {value ? "Replace cover" : "Upload cover"}
          </Button>
          {value && (
            <Button
              size="sm"
              variant="ghost"
              disabled={uploading}
              onClick={() => onChange("")}
              className="rounded-lg text-slate-300 hover:bg-white/[0.06]"
            >
              <X className="mr-1.5 h-3.5 w-3.5" /> Remove
            </Button>
          )}
        </div>
      </div>
      {error && <p className="mt-1.5 text-[11px] text-rose-300">{error}</p>}
    </div>
  );
}
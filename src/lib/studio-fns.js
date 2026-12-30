import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertLimit, recordUsage, logEvent } from "@/lib/plan.server";

export const createProject = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        scriptId: z.string().optional(),
        ideaId: z.string().optional(),
        title: z.string().min(2).max(200),
        aspect_ratio: z.enum(["9:16", "16:9", "1:1"]).optional(),
        duration: z.number().min(15).max(600).optional(),
        voice: z.enum(["river", "honey", "sunny", "storm", "spark"]).optional(),
        style: z.string().max(60).optional(),
        watermark: z.boolean().optional(),
        brand_color: z.string().max(20).optional(),
        subtitles: z.boolean().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    await assertLimit(base44, context.user, "video");
    const project = await base44.entities.VideoProject.create({
      title: data.title,
      script_id: data.scriptId || "",
      idea_id: data.ideaId || "",
      aspect_ratio: data.aspect_ratio || "9:16",
      duration: data.duration || 30,
      voice: data.voice || "river",
      style: data.style || "Faceless documentary",
      watermark: data.watermark ?? true,
      brand_color: data.brand_color || "#8B5CF6",
      subtitles: data.subtitles ?? true,
      status: "Draft",
      progress: 10,
    });
    await recordUsage(base44, "video", { ref_id: project.id, detail: `${data.duration || 30}s project` });
    await logEvent(base44, { action: "project.created", target_type: "VideoProject", target_id: project.id });
    return { project };
  });

export const updateProject = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        id: z.string(),
        title: z.string().min(1).max(200).optional(),
        aspect_ratio: z.enum(["9:16", "16:9", "1:1"]).optional(),
        duration: z.number().min(15).max(600).optional(),
        voice: z.enum(["river", "honey", "sunny", "storm", "spark"]).optional(),
        style: z.string().max(60).optional(),
        caption: z.string().max(2200).optional(),
        hashtags: z.string().max(400).optional(),
        watermark: z.boolean().optional(),
        subtitles: z.boolean().optional(),
        brand_color: z.string().max(20).optional(),
        music: z.string().max(80).optional(),
        status: z.enum(["Draft", "Storyboard", "Assets ready", "Ready", "Failed"]).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { id, ...patch } = data;
    return base44.entities.VideoProject.update(id, patch);
  });

export const deleteProject = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => z.object({ id: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    await base44.entities.VideoScene.deleteMany({ project_id: data.id });
    await base44.entities.PublishingJob.deleteMany({ project_id: data.id });
    await base44.entities.VideoProject.delete(data.id);
    await logEvent(base44, { action: "project.deleted", target_type: "VideoProject", target_id: data.id });
    return { ok: true };
  });

export const updateScript = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        id: z.string(),
        title: z.string().max(200).optional(),
        hook: z.string().max(400).optional(),
        body: z.string().max(14000).optional(),
        conclusion: z.string().max(600).optional(),
        cta: z.string().max(300).optional(),
        status: z.enum(["Draft", "Approved"]).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { id, ...patch } = data;
    const full_text = [patch.hook, patch.body, patch.conclusion, patch.cta].filter(Boolean).join("\n\n");
    const existing = await base44.entities.VideoScript.get(id);
    const merged = {
      hook: patch.hook ?? existing.hook,
      body: patch.body ?? existing.body,
      conclusion: patch.conclusion ?? existing.conclusion,
      cta: patch.cta ?? existing.cta,
    };
    const text = [merged.hook, merged.body, merged.conclusion, merged.cta].filter(Boolean).join("\n\n");
    return base44.entities.VideoScript.update(id, {
      ...patch,
      full_text: text || full_text,
      word_count: (text || full_text).split(/\s+/).filter(Boolean).length,
    });
  });
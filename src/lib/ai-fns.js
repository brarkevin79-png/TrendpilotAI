import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertLimit, recordUsage, logEvent } from "@/lib/plan.server";
import { buildTrendPrompt, normalizeTrendRows, TREND_MODEL } from "@/lib/trends.server";
import { splitNarration } from "@/lib/narration";
import { buildScriptPrompt } from "@/lib/script-prompt";
import {
  invokeJson,
  trendSchema,
  ideaSchema,
  scriptSchema,
  sceneSchema,
  growthSchema,
  competitorSchema,
  captionSchema,
} from "@/lib/llm.server";

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(Number(n) || 0)));

const today = () => new Date().toISOString().slice(0, 10);

export const generateTrends = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        niche: z.string().min(2).max(120),
        audience: z.string().max(300).optional(),
        language: z.string().max(60).optional(),
        market: z.string().max(80).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    await assertLimit(base44, context.user, "trend");

    const prompt = buildTrendPrompt({
      niche: data.niche,
      audience: data.audience,
      market: data.market,
      language: data.language,
      date: today(),
    });

    const result = await invokeJson(base44, {
      prompt,
      schema: trendSchema,
      model: TREND_MODEL,
      internet: true,
    });

    const rows = normalizeTrendRows(result, data.niche);

    if (!rows.length) throw new Error("The research service returned no topics. Please try again.");

    const created = await base44.entities.TrendResearch.bulkCreate(rows);
    await recordUsage(base44, "trend", { model: "gemini_3_flash", detail: data.niche });
    await logEvent(base44, { action: "trends.generated", target_type: "TrendResearch", detail: `${rows.length} topics · ${data.niche}` });
    return { trends: created };
  });

export const generateIdeas = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        niche: z.string().min(2).max(120),
        audience: z.string().max(300).optional(),
        tone: z.string().max(40).optional(),
        count: z.number().min(5).max(20).optional(),
        trends: z.array(z.string().max(200)).max(10).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    await assertLimit(base44, context.user, "idea");
    const count = data.count || 10;

    const prompt = `You are a short-form video strategist. Generate ${count} ORIGINAL faceless video ideas for the "${data.niche}" niche${data.audience ? `, audience: ${data.audience}` : ""}${data.tone ? `, tone: ${data.tone}` : ""}.
${data.trends?.length ? `Ground them in these current trends:\n- ${data.trends.join("\n- ")}` : "Ground them in durable audience questions in this niche."}
For each idea return: title (max 70 chars), hook (the first spoken line, max 20 words), concept (2 sentences), audience, suggested_length (15s/30s/45s/60s), format (e.g. "Faceless narration + stock b-roll", "Kinetic text", "Listicle"), reason (why it should perform), trend_sources (which trends or themes it draws on), score (0-100 confidence).
Ideas must be original: do not propose remaking a specific creator's video, and do not invent statistics. If an idea depends on a fact, phrase it so the fact can be verified in the script step.`;

    const result = await invokeJson(base44, { prompt, schema: ideaSchema });
    const rows = (result?.ideas || []).slice(0, count).map((i) => ({
      title: String(i.title || "").slice(0, 160),
      hook: String(i.hook || "").slice(0, 300),
      concept: String(i.concept || "").slice(0, 900),
      audience: String(i.audience || data.audience || "").slice(0, 200),
      suggested_length: String(i.suggested_length || "30s").slice(0, 12),
      format: String(i.format || "Faceless narration").slice(0, 120),
      reason: String(i.reason || "").slice(0, 500),
      trend_sources: Array.isArray(i.trend_sources) ? i.trend_sources.slice(0, 4).map((s) => String(s).slice(0, 160)) : [],
      score: clamp(i.score),
      niche: data.niche,
      status: "New",
    }));

    if (!rows.length) throw new Error("No ideas were generated. Please try again.");

    const created = await base44.entities.ContentIdea.bulkCreate(rows);
    await recordUsage(base44, "idea", { detail: `${rows.length} ideas` });
    await logEvent(base44, { action: "ideas.generated", target_type: "ContentIdea", detail: `${rows.length} ideas · ${data.niche}` });
    return { ideas: created };
  });

export const generateScript = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        ideaId: z.string().optional(),
        topic: z.string().min(3).max(300),
        duration: z.number().min(15).max(600).optional(),
        tone: z.string().max(40).optional(),
        niche: z.string().max(120).optional(),
        audience: z.string().max(300).optional(),
        hook: z.string().max(300).optional(),
        language: z.string().max(60).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const duration = data.duration || 30;

    const prompt = buildScriptPrompt({
      topic: data.topic,
      duration,
      tone: data.tone,
      niche: data.niche,
      audience: data.audience,
      hook: data.hook,
      language: data.language,
    });

    const result = await invokeJson(base44, { prompt, schema: scriptSchema });
    const full_text = [result.hook, result.body, result.conclusion, result.cta].filter(Boolean).join("\n\n");

    const script = await base44.entities.VideoScript.create({
      idea_id: data.ideaId || "",
      title: String(result.title || data.topic).slice(0, 200),
      duration,
      tone: data.tone || "Educational",
      hook: String(result.hook || "").slice(0, 400),
      body: String(result.body || "").slice(0, 14000),
      conclusion: String(result.conclusion || "").slice(0, 600),
      cta: String(result.cta || "").slice(0, 300),
      full_text: full_text.slice(0, 30000),
      word_count: full_text.split(/\s+/).filter(Boolean).length,
      source_notes: String(result.source_notes || "").slice(0, 600),
      status: "Draft",
    });

    if (data.ideaId) {
      await base44.entities.ContentIdea.update(data.ideaId, { status: "Used" }).catch(() => {});
    }
    await recordUsage(base44, "script", { detail: `${duration}s` });
    await logEvent(base44, { action: "script.generated", target_type: "VideoScript", target_id: script.id });
    return { script };
  });

export const planScenes = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => z.object({ projectId: z.string(), scriptId: z.string().optional() }).parse(data))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const project = await base44.entities.VideoProject.get(data.projectId);
    const scriptId = data.scriptId || project.script_id;
    if (!scriptId) throw new Error("This project has no script yet.");
    const script = await base44.entities.VideoScript.get(scriptId);

    const duration = project.duration || 30;
    const longForm = duration > 90;
    const sceneCount = Math.max(3, Math.min(longForm ? 24 : 6, Math.round(duration / 8)));
    const topic = project.title || script.title || "this video";
    const prompt = `You are the visual director for a ${longForm ? `${Math.round(duration / 60)}-minute long-form` : `${duration}-second short`} ${project.aspect_ratio || "9:16"} video.
Topic: "${topic}"
Script:
"""
${(script.full_text || "").slice(0, longForm ? 9000 : 3000)}
"""

Split the script into exactly ${sceneCount} scenes, in order, and design a visual for each that shows WHAT THIS SCRIPT IS ACTUALLY ABOUT rather than generic stock imagery.

Rules for every visual_prompt:
- Name the concrete subject of the scene: the real person, event, place, object, era or idea the narration is about, plus a specific setting, time period and action, so the image is unmistakably about this topic.
- History, historical figures and past events: depict those exact people by name with period-accurate clothing, hairstyle, surroundings and artefacts, in the style of a cinematic historical reenactment or a museum-grade period portrait. Describe the person's distinguishing features as shown in historical portraits so the figure is recognisable (for example "Napoleon Bonaparte in his mid-30s, dark wavy hair, bicorne hat, grey redingote, 1805 battlefield, cannon smoke"). Never substitute a generic modern person.
- Living public figures and brands: do not recreate a face or logo, show the setting, the moment or a symbolic detail instead.
- Places, products, animals, science: show the actual place, object, species or mechanism described.
- Copyright-free only: no text, captions, logos, watermarks, copyrighted stills or copyrighted characters.
- Include lighting, mood, era, camera angle and lens.

For each scene return:
- text: the exact narration lines for that scene (verbatim or lightly trimmed from the script, in order, covering the whole script).
- visual_prompt: 40-70 words written as one detailed image prompt following the rules above.
- duration: seconds (numbers, total roughly ${duration}).
Visual style: ${project.style || "Faceless documentary"}.`;

    const result = await invokeJson(base44, { prompt, schema: sceneSchema });
    const scenes = (result?.scenes || []).slice(0, sceneCount);
    if (!scenes.length) throw new Error("Scene planning returned nothing. Please try again.");

    await base44.entities.VideoScene.deleteMany({ project_id: data.projectId });

    const created = await base44.entities.VideoScene.bulkCreate(
      scenes.map((s, i) => ({
        project_id: data.projectId,
        order: i + 1,
        text: String(s.text || "").slice(0, 1200),
        visual_prompt: String(s.visual_prompt || "").slice(0, 800),
        duration: Math.max(2, Math.min(45, Number(s.duration) || Math.round(duration / scenes.length))),
      })),
    );

    await base44.entities.VideoProject.update(data.projectId, { status: "Storyboard", progress: 30, error: "" });
    await logEvent(base44, { action: "scenes.planned", target_type: "VideoProject", target_id: data.projectId, detail: `${created.length} scenes` });
    return { scenes: created };
  });

export const generateSceneImage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => z.object({ sceneId: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const scene = await base44.entities.VideoScene.get(data.sceneId);
    const project = await base44.entities.VideoProject.get(scene.project_id);
    const aspect = project.aspect_ratio === "16:9" ? "16:9" : project.aspect_ratio === "1:1" ? "1:1" : "9:16";

    const { url } = await base44.asServiceRole.integrations.Core.GenerateImage({
      prompt: `${scene.visual_prompt}
Render exactly the subject, era and setting described. When a historical figure is named, depict that person recognisably with period-accurate costume, hairstyle and surroundings, in the style of a cinematic historical reenactment. Cinematic lighting, high detail, professional short-form video still, no text overlays, no watermarks, no logos.`,
      aspect_ratio: aspect,
    });
    const updated = await base44.entities.VideoScene.update(data.sceneId, { image_url: url });
    await recordUsage(base44, "image", { ref_id: data.sceneId, detail: aspect });
    return { scene: updated };
  });

export const animateScene = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => z.object({ sceneId: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const scene = await base44.entities.VideoScene.get(data.sceneId);
    const project = await base44.entities.VideoProject.get(scene.project_id);
    const aspect = project.aspect_ratio === "16:9" ? "16:9" : "9:16";

    const { url } = await base44.asServiceRole.integrations.Core.GenerateVideo({
      prompt: `${scene.visual_prompt}. Slow cinematic camera movement, atmospheric, seamless loop, no text, no logos, no people speaking to camera.`,
      duration: 6,
      aspect_ratio: aspect,
      generate_audio: false,
    });
    const updated = await base44.entities.VideoScene.update(data.sceneId, { clip_url: url });
    await recordUsage(base44, "video", { units: 6, ref_id: data.sceneId, detail: "scene clip" });
    return { scene: updated };
  });

export const generateNarration = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => z.object({ projectId: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const project = await base44.entities.VideoProject.get(data.projectId);
    if (!project.script_id) throw new Error("Add a script to this project before generating narration.");
    const script = await base44.entities.VideoScript.get(project.script_id);
    const text = (script.full_text || "").trim();
    if (!text) throw new Error("The script is empty.");
    const parts = splitNarration(text);
    if (!parts.length) throw new Error("The script is empty.");

    try {
      // One speech call covers a few minutes, so a long script is voiced in order
      // and every part is kept so the preview can play them back to back.
      const urls = [];
      for (const part of parts) {
        const { url } = await base44.asServiceRole.integrations.Core.GenerateSpeech({
          text: part,
          voice: project.voice || "river",
        });
        urls.push(url);
      }
      const updated = await base44.entities.VideoProject.update(data.projectId, {
        narration_url: urls[0],
        narration_parts: urls,
        status: "Assets ready",
        progress: 70,
        error: "",
      });
      await recordUsage(base44, "narration", {
        units: Math.ceil(text.length / 50),
        ref_id: data.projectId,
        detail: `${urls.length} part(s)`,
      });
      await logEvent(base44, { action: "narration.generated", target_type: "VideoProject", target_id: data.projectId });
      return { project: updated };
    } catch (error) {
      await base44.entities.VideoProject.update(data.projectId, {
        status: "Failed",
        error: `Narration failed: ${error?.message || "unknown error"}`,
      });
      throw error;
    }
  });

export const generateCaption = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) => z.object({ projectId: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const project = await base44.entities.VideoProject.get(data.projectId);
    const script = project.script_id
      ? await base44.entities.VideoScript.get(project.script_id).catch(() => null)
      : null;
    const scenes = await base44.entities.VideoScene.filter({ project_id: data.projectId }, { sort: "order" });

    const longForm = (project.duration || 30) > 90;
    const prompt = `Write publishing copy for a ${longForm ? `${Math.round((project.duration || 30) / 60)}-minute long-form faceless video` : `${project.duration || 30}-second faceless short video`} titled "${project.title}".
Script:
"""
${(script?.full_text || scenes.map((s) => s.text).join(" ")).slice(0, longForm ? 6000 : 2500)}
"""
Return:
- caption: 2 short lines for Instagram Reels, engaging but honest, max 200 characters, no hashtags inside it.
- hashtags: 8-12 relevant hashtags separated by spaces, no invented brand names.
- youtube_title: ${longForm ? "a YouTube title under 70 characters that earns the click honestly" : "a YouTube Shorts title under 70 characters, honest and specific"}.
Never promise guaranteed results and never invent statistics.`;

    const result = await invokeJson(base44, { prompt, schema: captionSchema });
    const updated = await base44.entities.VideoProject.update(data.projectId, {
      caption: String(result.caption || "").slice(0, 2200),
      hashtags: String(result.hashtags || "").slice(0, 400),
    });
    return { project: updated, youtube_title: result.youtube_title || project.title };
  });

export const generateGrowthReport = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    await assertLimit(base44, context.user, "growth");

    const [analytics, projects, jobs] = await Promise.all([
      base44.entities.SocialAnalytic.filter({ created_by_id: context.user.id }, { sort: "-views", limit: 100 }),
      base44.entities.VideoProject.filter({ created_by_id: context.user.id }, { sort: "-created_date", limit: 30 }),
      base44.entities.PublishingJob.filter({ created_by_id: context.user.id }, { sort: "-created_date", limit: 30 }),
    ]);

    if (!analytics.length) {
      throw new Error("Add performance data first: import your views, likes and watch time on the Analytics page, then run the coach.");
    }

    const dataSummary = {
      videos: analytics.map((a) => ({
        platform: a.platform,
        title: a.title,
        views: a.views || 0,
        likes: a.likes || 0,
        comments: a.comments || 0,
        shares: a.shares || 0,
        watch_time_seconds: a.watch_time_seconds || 0,
        subscribers_gained: a.subscribers_gained || 0,
        published_at: a.published_at || "",
      })),
      produced: projects.map((p) => ({ title: p.title, duration: p.duration, status: p.status })),
      published_jobs: jobs.filter((j) => j.status === "Published").length,
    };

    const prompt = `You are a pragmatic short-form growth analyst. Analyse ONLY the data below and produce a weekly report. Never promise viral growth, guaranteed subscribers or specific view counts. If the data is too thin for a claim, say so plainly.
DATA:
${JSON.stringify(dataSummary).slice(0, 6000)}

Return:
- headline: one specific sentence summarising the week.
- summary: 3-4 sentences on what the numbers actually show, naming the best and weakest videos.
- recommendations: 4-6 concrete actions, each starting with a verb. Include which topics to explore, which hooks to reuse, what to improve on weak videos, and what to publish next.
- best_topics: topic or theme names that performed best (from the titles).
- best_hooks: hook patterns that appear to work, derived from the titles. Say "not enough data" if so.
- best_lengths: which durations perform better based on available evidence.
- next_video: one specific video to publish next with a working title and why.
- data_coverage: what data is missing that would make this analysis stronger.`;

    const result = await invokeJson(base44, { prompt, schema: growthSchema });
    const report = await base44.entities.GrowthReport.create({
      period: new Date().toISOString().slice(0, 10),
      headline: String(result.headline || "").slice(0, 300),
      summary: String(result.summary || "").slice(0, 2000),
      recommendations: (result.recommendations || []).slice(0, 8).map((r) => String(r).slice(0, 400)),
      best_topics: (result.best_topics || []).slice(0, 8).map((r) => String(r).slice(0, 160)),
      best_hooks: (result.best_hooks || []).slice(0, 8).map((r) => String(r).slice(0, 200)),
      best_lengths: String(result.best_lengths || "").slice(0, 400),
      next_video: String(result.next_video || "").slice(0, 600),
      metrics_snapshot: JSON.stringify({
        videos: analytics.length,
        views: analytics.reduce((s, a) => s + (a.views || 0), 0),
        likes: analytics.reduce((s, a) => s + (a.likes || 0), 0),
        comments: analytics.reduce((s, a) => s + (a.comments || 0), 0),
      }),
      data_coverage: String(result.data_coverage || "").slice(0, 600),
    });

    await recordUsage(base44, "growth", { detail: `${analytics.length} videos analysed` });
    await logEvent(base44, { action: "growth.report_generated", target_type: "GrowthReport", target_id: report.id });
    return { report };
  });

export const researchCompetitor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        platform: z.enum(["YouTube", "Instagram"]),
        handle: z.string().min(2).max(120),
        url: z.string().max(300).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    await assertLimit(base44, context.user, "competitor");

    const prompt = `Research the PUBLIC ${data.platform} channel "${data.handle}"${data.url ? ` (${data.url})` : ""}.
Use web search for publicly available information only. Do not attempt to access private data, and do not reproduce their scripts, thumbnails or captions.
Return:
- niche: the channel's niche in a few words.
- themes: 4-6 recurring public content themes.
- posting_frequency: approximate public publishing cadence, with the word "approximate".
- top_topics: 4-6 topics that appear to perform best publicly.
- formats: the video formats they use (e.g. talking head, voiceover b-roll, listicle).
- engagement_notes: what public signals are available. If no reliable public numbers exist, say "No reliable public engagement data found" and never invent figures.
- gaps: 3-5 content gaps the audience is not being served.
- opportunities: 3-5 ORIGINAL video ideas for our creator inspired by the gaps (never copies of their videos).
- data_notes: what was actually verified vs estimated, and the sources used.
If the channel cannot be identified from public sources, say so in data_notes and keep every list empty except opportunities.`;

    const result = await invokeJson(base44, {
      prompt,
      schema: competitorSchema,
      model: "gemini_3_flash",
      internet: true,
    });

    const profile = await base44.entities.CompetitorProfile.create({
      platform: data.platform,
      handle: data.handle.replace(/^@/, ""),
      url: data.url || "",
      niche: String(result.niche || "").slice(0, 200),
      themes: (result.themes || []).slice(0, 8).map((t) => String(t).slice(0, 160)),
      posting_frequency: String(result.posting_frequency || "").slice(0, 200),
      top_topics: (result.top_topics || []).slice(0, 8).map((t) => String(t).slice(0, 160)),
      formats: (result.formats || []).slice(0, 8).map((t) => String(t).slice(0, 120)),
      engagement_notes: String(result.engagement_notes || "").slice(0, 800),
      gaps: (result.gaps || []).slice(0, 8).map((t) => String(t).slice(0, 300)),
      opportunities: (result.opportunities || []).slice(0, 8).map((t) => String(t).slice(0, 400)),
      data_notes: String(result.data_notes || "").slice(0, 800),
      researched_at: new Date().toISOString(),
    });

    await recordUsage(base44, "competitor", { model: "gemini_3_flash", detail: `${data.platform} · ${data.handle}` });
    await logEvent(base44, { action: "competitor.researched", target_type: "CompetitorProfile", target_id: profile.id });
    return { profile };
  });
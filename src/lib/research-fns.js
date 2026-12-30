import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { recordUsage, logEvent } from "@/lib/plan.server";
import { invokeJson, researchSchema, scriptSchema } from "@/lib/llm.server";
import { buildScriptPrompt } from "@/lib/script-prompt";

export const TOPIC_TYPES = ["Life story", "History", "News", "Explainer"];

const TYPE_GUIDE = {
  "Life story":
    "A person's life story. Cover where they came from, the turning points, what they built or achieved, the setbacks, and where the story stands now. Only widely reported facts about their public life.",
  History:
    "A historical event, era or figure. Be precise about dates, places and causes, and separate what historians agree on from what is disputed.",
  News:
    "A current news story. Focus on what is actually reported in the last 14 days, name the outlets, and mark anything still developing or based on a single source.",
  Explainer:
    "An explainer topic. Focus on how it works, why it matters, the key numbers, and the most common misconceptions.",
};

const clean = (value, max) => String(value || "").slice(0, max);
const cleanList = (rows, count, each) =>
  Array.isArray(rows)
    ? rows
        .slice(0, count)
        .map((row) => clean(row, each))
        .filter(Boolean)
    : [];

export const researchTopic = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((data) =>
    z
      .object({
        topic: z.string().min(3).max(200),
        topicType: z.enum(TOPIC_TYPES),
        duration: z.number().min(15).max(600).optional(),
        tone: z.string().max(40).optional(),
        language: z.string().max(60).optional(),
        niche: z.string().max(120).optional(),
        audience: z.string().max(300).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const duration = data.duration || 60;
    const today = new Date().toISOString().slice(0, 10);

    const brief = await invokeJson(base44, {
      prompt: `You are a fact-checking researcher preparing a video brief for a faceless creator. Today is ${today}.

TOPIC: "${data.topic}"
KIND: ${data.topicType} — ${TYPE_GUIDE[data.topicType]}

Use web search. Work only from publicly available, reputable sources.
Hard rules:
- Never invent a date, number, quote, name or event. If a detail cannot be verified, leave it out and note it in caution_notes.
- No private information about any person: no home addresses, health details, unproven allegations, or anything about minors.
- Separate what is well documented from what is commonly claimed online but disputed.

Return:
- summary: 3-5 sentences on what this topic is and why it matters.
- key_facts: 6-10 concrete verified facts, one sentence each, each of which a creator could safely state on camera.
- timeline: 4-10 milestones as "YEAR — what happened", in chronological order. Empty list if the topic has no chronology.
- key_people: 3-8 entries as "Name — their role in this story".
- angles: 4-6 distinct angles for a faceless short video, each one sentence and specific to this topic, not generic advice.
- hooks: 4-6 opening lines under 20 words that create curiosity without clickbait or false claims.
- sources: 3-6 sources you actually used, each as "Publisher — headline (URL)".
- caution_notes: what the creator must verify before publishing, and anything widely repeated that is wrong, disputed or out of date.
- confidence: how thoroughly this could be verified.`,
      schema: researchSchema,
      model: "gemini_3_flash",
      internet: true,
    });

    const briefText = [
      `Summary: ${clean(brief.summary, 2000)}`,
      brief.key_facts?.length ? `Key facts:\n- ${brief.key_facts.join("\n- ")}` : "",
      brief.timeline?.length ? `Timeline:\n- ${brief.timeline.join("\n- ")}` : "",
      brief.key_people?.length ? `People involved:\n- ${brief.key_people.join("\n- ")}` : "",
      brief.caution_notes ? `Do not state anything that contradicts this note: ${brief.caution_notes}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const scriptResult = await invokeJson(base44, {
      prompt: buildScriptPrompt({
        topic: data.topic,
        duration,
        tone: data.tone,
        niche: data.niche,
        audience: data.audience,
        language: data.language,
        research: briefText,
      }),
      schema: scriptSchema,
    });

    const full_text = [scriptResult.hook, scriptResult.body, scriptResult.conclusion, scriptResult.cta]
      .filter(Boolean)
      .join("\n\n");

    const script = await base44.entities.VideoScript.create({
      idea_id: "",
      title: clean(scriptResult.title || data.topic, 200),
      duration,
      tone: data.tone || "Educational",
      hook: clean(scriptResult.hook, 400),
      body: clean(scriptResult.body, 14000),
      conclusion: clean(scriptResult.conclusion, 600),
      cta: clean(scriptResult.cta, 300),
      full_text: full_text.slice(0, 30000),
      word_count: full_text.split(/\s+/).filter(Boolean).length,
      source_notes: clean(scriptResult.source_notes, 600),
      status: "Draft",
    });

    const research = await base44.entities.TopicResearch.create({
      topic: data.topic,
      topic_type: data.topicType,
      duration,
      summary: clean(brief.summary, 2000),
      key_facts: cleanList(brief.key_facts, 12, 300),
      timeline: cleanList(brief.timeline, 12, 300),
      key_people: cleanList(brief.key_people, 10, 240),
      angles: cleanList(brief.angles, 8, 400),
      hooks: cleanList(brief.hooks, 8, 240),
      sources: cleanList(brief.sources, 8, 400),
      caution_notes: clean(brief.caution_notes, 1200),
      confidence: researchSchema.properties.confidence.enum.includes(brief.confidence)
        ? brief.confidence
        : "Partly verified",
      script_id: script.id,
      status: "Script ready",
      research_date: new Date().toISOString(),
    });

    await recordUsage(base44, "script", { model: "gemini_3_flash", detail: `research · ${data.topic}` });
    await logEvent(base44, {
      action: "topic.researched",
      target_type: "TopicResearch",
      target_id: research.id,
      detail: data.topic,
    });

    return { research, script };
  });
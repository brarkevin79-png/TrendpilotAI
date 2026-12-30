// Thin, validated wrapper around the platform's LLM integration. Every AI
// service in this app goes through here so a provider can be swapped in one place.
export async function invokeJson(base44, { prompt, schema, model = "automatic", internet = false, maxModel }) {
  const chosen = maxModel || model;
  const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: schema,
    model: chosen,
    ...(internet ? { add_context_from_internet: true } : {}),
  });
  return typeof result === "string" ? JSON.parse(result) : result;
}

export const trendSchema = {
  type: "object",
  properties: {
    topics: {
      type: "array",
      items: {
        type: "object",
        properties: {
          topic: { type: "string" },
          explanation: { type: "string" },
          source_name: { type: "string" },
          source_url: { type: "string" },
          trend_direction: { type: "string", enum: ["Rising", "Steady", "Declining"] },
          popularity_metric: { type: "string" },
          momentum_note: { type: "string" },
          competition: { type: "string", enum: ["Low", "Medium", "High"] },
          competition_note: { type: "string" },
          seasonal_note: { type: "string" },
          suggested_angle: { type: "string" },
          opportunity_score: { type: "number" },
          score_breakdown: { type: "string" },
          data_type: { type: "string", enum: ["Measured", "Estimated", "Mixed"] },
          sources: { type: "array", items: { type: "string" } },
        },
        required: [
          "topic",
          "explanation",
          "source_name",
          "trend_direction",
          "popularity_metric",
          "competition",
          "suggested_angle",
          "opportunity_score",
          "score_breakdown",
          "data_type",
        ],
      },
    },
  },
  required: ["topics"],
};

export const ideaSchema = {
  type: "object",
  properties: {
    ideas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          hook: { type: "string" },
          concept: { type: "string" },
          audience: { type: "string" },
          suggested_length: { type: "string" },
          format: { type: "string" },
          reason: { type: "string" },
          trend_sources: { type: "array", items: { type: "string" } },
          score: { type: "number" },
        },
        required: ["title", "hook", "concept", "reason"],
      },
    },
  },
  required: ["ideas"],
};

export const scriptSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    hook: { type: "string" },
    body: { type: "string" },
    conclusion: { type: "string" },
    cta: { type: "string" },
    source_notes: { type: "string" },
  },
  required: ["title", "hook", "body", "conclusion"],
};

export const sceneSchema = {
  type: "object",
  properties: {
    scenes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          visual_prompt: { type: "string" },
          duration: { type: "number" },
        },
        required: ["text", "visual_prompt"],
      },
    },
  },
  required: ["scenes"],
};

export const growthSchema = {
  type: "object",
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    recommendations: { type: "array", items: { type: "string" } },
    best_topics: { type: "array", items: { type: "string" } },
    best_hooks: { type: "array", items: { type: "string" } },
    best_lengths: { type: "string" },
    next_video: { type: "string" },
    data_coverage: { type: "string" },
  },
  required: ["headline", "summary", "recommendations"],
};

export const competitorSchema = {
  type: "object",
  properties: {
    niche: { type: "string" },
    themes: { type: "array", items: { type: "string" } },
    posting_frequency: { type: "string" },
    top_topics: { type: "array", items: { type: "string" } },
    formats: { type: "array", items: { type: "string" } },
    engagement_notes: { type: "string" },
    gaps: { type: "array", items: { type: "string" } },
    opportunities: { type: "array", items: { type: "string" } },
    data_notes: { type: "string" },
  },
  required: ["niche", "themes", "gaps", "opportunities", "data_notes"],
};

export const captionSchema = {
  type: "object",
  properties: {
    caption: { type: "string" },
    hashtags: { type: "string" },
    youtube_title: { type: "string" },
  },
  required: ["caption", "hashtags", "youtube_title"],
};

export const researchSchema = {
  type: "object",
  properties: {
    summary: { type: "string" },
    key_facts: { type: "array", items: { type: "string" } },
    timeline: { type: "array", items: { type: "string" } },
    key_people: { type: "array", items: { type: "string" } },
    angles: { type: "array", items: { type: "string" } },
    hooks: { type: "array", items: { type: "string" } },
    sources: { type: "array", items: { type: "string" } },
    caution_notes: { type: "string" },
    confidence: { type: "string", enum: ["Verified", "Partly verified", "Thin"] },
  },
  required: ["summary", "key_facts", "angles", "hooks", "sources", "caution_notes", "confidence"],
};
// Shared trend-research prompt and row normalisation, used by the manual
// research action (ai-fns) and the scheduled auto-refresh route.

export const TREND_MODEL = "gemini_3_flash";

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(Number(n) || 0)));

export function buildTrendPrompt({ niche, audience, language, market, date }) {
  return `You are a trend researcher for short-form video creators. Today is ${date}.
Research CURRENTLY trending topics in the "${niche}" niche${audience ? ` for an audience of: ${audience}` : ""}${market ? ` in market: ${market}` : ""}.
Use web search to find recent articles, news, search-interest reporting and social conversation from the last 30 days.

Return 6 topics. For each:
- topic: a specific, concrete subject someone could make a 30-60 second video about.
- explanation: 2 sentences on why it matters right now.
- source_name and source_url: a REAL source you actually found in search results. Never invent a URL. If you only have general knowledge, set source_name to "No live source retrieved" and source_url to "".
- trend_direction: Rising, Steady or Declining.
- popularity_metric: ONLY a figure you actually found (e.g. "Google Trends interest 78/100"). If no measured figure is available, write a qualitative note such as "No measured volume available — qualitative signal only" and never invent numbers.
- momentum_note: what is driving the momentum.
- competition: Low, Medium or High for short-form video coverage.
- competition_note: one sentence of evidence for that estimate.
- seasonal_note: seasonal relevance or "Not seasonal".
- suggested_angle: an original video angle (never a copy of an existing video).
- opportunity_score: 0-100 computed from momentum 40%, competition 30% (lower competition = higher score), audience fit 20%, seasonal timing 10%.
- score_breakdown: show the four weighted components and their points, e.g. "Momentum 34/40 · Competition 22/30 · Audience fit 17/20 · Season 9/10".
- data_type: "Measured" only if popularity_metric contains a real retrieved figure, "Estimated" if it is qualitative, "Mixed" if both.
- sources: the real URLs you used (empty array if none).
${language ? `Write all prose in ${language}.` : ""}
Never fabricate statistics, quotes or news events.`;
}

export function normalizeTrendRows(result, niche) {
  return (result?.topics || []).slice(0, 8).map((t) => ({
    niche,
    topic: String(t.topic || "").slice(0, 200),
    explanation: String(t.explanation || "").slice(0, 800),
    source_name: String(t.source_name || "").slice(0, 160),
    source_url: String(t.source_url || "").slice(0, 500),
    research_date: new Date().toISOString(),
    trend_direction: ["Rising", "Steady", "Declining"].includes(t.trend_direction) ? t.trend_direction : "Steady",
    popularity_metric: String(t.popularity_metric || "").slice(0, 300),
    momentum_note: String(t.momentum_note || "").slice(0, 400),
    competition: ["Low", "Medium", "High"].includes(t.competition) ? t.competition : "Medium",
    competition_note: String(t.competition_note || "").slice(0, 400),
    seasonal_note: String(t.seasonal_note || "").slice(0, 240),
    suggested_angle: String(t.suggested_angle || "").slice(0, 600),
    opportunity_score: clamp(t.opportunity_score),
    score_breakdown: String(t.score_breakdown || "").slice(0, 300),
    data_type: ["Measured", "Estimated", "Mixed"].includes(t.data_type) ? t.data_type : "Estimated",
    sources: Array.isArray(t.sources) ? t.sources.filter((s) => typeof s === "string").slice(0, 5) : [],
    saved: false,
  }));
}
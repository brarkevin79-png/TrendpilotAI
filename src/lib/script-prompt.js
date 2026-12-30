// The spoken-script prompt, shared by topic videos and researched topics so both
// produce the same structure. Pure function: no server imports.
export const buildScriptPrompt = ({ topic, duration = 30, tone, niche, audience, hook, language, research }) => {
  const longForm = duration > 90;
  const words = Math.round(duration * 2.5);

  return `Write a spoken script for a ${longForm ? `${Math.round(duration / 60)}-minute long-form video` : `${duration}-second vertical video`}. The spoken words must total between ${Math.round(words * 0.9)} and ${Math.round(words * 1.15)} words — count them and stay inside that range.
Topic: "${topic}"${hook ? `\nOpening hook to build on: "${hook}"` : ""}
Niche: ${niche || "general"}${audience ? ` · Audience: ${audience}` : ""}
Tone: ${tone || "Educational"}.
${research ? `\nGround every factual claim in this research brief. Do not contradict it, and do not add facts that are not in it unless they are common knowledge.\n"""\n${research}\n"""\n` : ""}
Structure:
- hook: the first line, under 20 words, must create curiosity without clickbait or false claims.
- body: ${longForm ? "8-16 paragraphs of spoken narration grouped into clear sections, with transitions that carry the viewer from one point to the next. Short sentences, no stage directions, no emojis." : "2-4 short paragraphs of spoken narration with clear transitions. Short sentences, no stage directions, no emojis."}
- conclusion: one sentence that lands the point.
- cta: one short call to action (follow, save, comment) or "" if none fits.
- source_notes: name the kind of sources a creator should verify before publishing (never invent statistics, quotes or events inside the script). If you state a fact, keep it general enough to be verifiable.
${language ? `Write in ${language}.` : ""}`;
};
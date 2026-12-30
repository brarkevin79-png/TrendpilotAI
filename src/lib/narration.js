// Speech generation handles a few minutes of audio per call, so a long-form
// script is voiced in ordered parts that stay inside that limit.
export const MAX_PART_CHARS = 4500;
export const MAX_NARRATION_PARTS = 6;

export function splitNarration(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const sentences = clean.match(/[^.!?]+[.!?]*\s*/g) || [clean];
  const parts = [];
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > MAX_PART_CHARS) {
      if (current.trim()) parts.push(current.trim());
      current = "";
      for (let i = 0; i < sentence.length; i += MAX_PART_CHARS) {
        parts.push(sentence.slice(i, i + MAX_PART_CHARS).trim());
      }
      continue;
    }
    if (current && (current + sentence).length > MAX_PART_CHARS) {
      parts.push(current.trim());
      current = "";
    }
    current += sentence;
  }

  if (current.trim()) parts.push(current.trim());
  return parts.filter(Boolean).slice(0, MAX_NARRATION_PARTS);
}
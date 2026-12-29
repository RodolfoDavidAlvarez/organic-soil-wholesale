/**
 * Public studio copy sanitizer for guides, calculator, and soil-science.
 * Rewrites retired names and withdrawn phrases before they reach visitors.
 */

const REPLACEMENTS = [
  [/Dan['’]s Gold(?: Dairy Compost)?/gi, "Simon's Gold"],
  [/Dans Gold/gi, "Simon's Gold"],
  [/Dan['’]s Drought Mix/gi, "Desert Defender"],
  [/Dan['’]s Drought/gi, "Desert Defender"],
  [/Soil Craft(?: Garden(?: & Planter)? Blend)?/gi, "Garden Craft"],
  [/BioFlora/gi, "Soil Seed & Water"],
  [/composted dairy manure/gi, "Simon's Gold dairy compost"],
  [/composted cow manure/gi, "Simon's Gold dairy compost"],
  [/aged manure compost/gi, "aged dairy compost"],
  [/dairy manure/gi, "dairy compost"],
  [/\bmanure\b/gi, "dairy compost"],
  [/pure,?\s+omri-certified worm castings/gi, "OMRI-certified high-quality vermicompost"],
  [/100%\s+pure worm castings/gi, "high-quality vermicompost"],
  [/pure worm castings/gi, "high-quality vermicompost"],
  [/premium worm castings/gi, "high-quality vermicompost"],
  [/worm castings/gi, "high-quality vermicompost"],
  [/worm casting\b/gi, "high-quality vermicompost"],
  [/\bpure dairy compost\b/gi, "dairy compost"],
  [/\bpure vermicompost\b/gi, "high-quality vermicompost"],
];

export function sanitizeStudioCopy(value) {
  if (typeof value !== "string" || !value) return value;
  let next = value;
  for (const [pattern, replacement] of REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }
  return next.replace(/\s{2,}/g, " ").trim();
}

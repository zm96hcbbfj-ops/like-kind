export const SECTIONS = [
  ["overview", "Overview"],
  ["highlights", "Highlights"],
  ["details", "Property details"],
  ["rent-roll", "Rent roll"],
  ["financials", "Financials"],
  ["calculator", "Calculator"],
  ["adu", "ADU potential"],
  ["systems", "Building systems"],
  ["neighborhood", "Neighborhood"],
  ["comps", "Comparables"],
  ["market", "Market"],
  ["developments", "New development"],
  ["council", "City council"],
  ["contact", "Contact"],
] as const;
export type SectionId = (typeof SECTIONS)[number][0];
export const sectionLabel = (id: string) => SECTIONS.find((s) => s[0] === id)?.[1] ?? id;

export const REQUEST_TYPES = { tour: "Tour", nda: "NDA", loi: "LOI" } as const;
export type RequestType = keyof typeof REQUEST_TYPES;

/** Engagement score: 10 per visit, 5 per minute (capped at 60 min), 2 per section seen, 25 per request. */
export function engagementScore(visits: number, seconds: number, sections: number, requests: number) {
  return Math.round(visits * 10 + Math.min(seconds / 60, 60) * 5 + sections * 2 + requests * 25);
}

export function csvCell(v: unknown) {
  let s = v == null ? "" : String(v);
  // Stop spreadsheet apps from running visitor-entered text as a formula.
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== "number") s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

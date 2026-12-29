import { sql } from "./db";
import { engagementScore } from "./sections";

const iso = (d: unknown) => new Date(d as string).toISOString();

export type LeadRow = {
  id: string; name: string; email: string; phone: string; createdAt: string; lastSeen: string;
  visits: number; seconds: number; sections: { section: string; seconds: number }[];
  visitLog: { startedAt: string; seconds: number; listingId: string }[];
  requests: { id: string; kind: string; createdAt: string; details: Record<string, string>; name: string; phone: string; listingId: string }[];
  score: number;
};

/** listingId null = all listings. */
export async function rankedLeads(listingId: string | null): Promise<LeadRow[]> {
  const [leads, visits, times, reqs] = await Promise.all([
    sql<{ id: string; name: string; email: string; phone: string; created_at: string }>("select * from om_leads"),
    sql<{ id: string; lead_id: string; listing_id: string; started_at: string; last_seen_at: string }>(
      "select * from om_visits where ($1::text is null or listing_id = $1) order by started_at desc", [listingId]),
    sql<{ visit_id: string; section: string; seconds: number }>(
      `select t.* from om_section_time t join om_visits v on v.id = t.visit_id where ($1::text is null or v.listing_id = $1)`, [listingId]),
    sql<{ id: string; lead_id: string; listing_id: string; kind: string; name: string; phone: string; details: Record<string, string>; created_at: string }>(
      "select * from om_requests where ($1::text is null or listing_id = $1) order by created_at desc", [listingId]),
  ]);
  const group = <T,>(xs: T[], k: (x: T) => string) => {
    const m = new Map<string, T[]>();
    for (const x of xs) { const key = k(x); const a = m.get(key); if (a) a.push(x); else m.set(key, [x]); }
    return m;
  };
  const tBy = group(times, (t) => t.visit_id), vBy = group(visits, (v) => v.lead_id), rBy = group(reqs, (r) => r.lead_id);
  const rows: LeadRow[] = [];
  for (const l of leads) {
    const vs = vBy.get(l.id) ?? [], rs = rBy.get(l.id) ?? [];
    if (listingId && !vs.length && !rs.length) continue;
    const per = new Map<string, number>();
    const visitLog = vs.map((v) => {
      let seconds = 0;
      for (const t of tBy.get(v.id) ?? []) { seconds += t.seconds; per.set(t.section, (per.get(t.section) ?? 0) + t.seconds); }
      return { startedAt: iso(v.started_at), seconds, listingId: v.listing_id };
    });
    const sections = [...per].map(([section, seconds]) => ({ section, seconds })).sort((a, b) => b.seconds - a.seconds);
    const seconds = sections.reduce((a, s) => a + s.seconds, 0);
    const seen = [iso(l.created_at), ...vs.map((v) => iso(v.last_seen_at)), ...rs.map((r) => iso(r.created_at))].sort();
    rows.push({
      id: l.id, name: l.name, email: l.email, phone: l.phone, createdAt: iso(l.created_at), lastSeen: seen[seen.length - 1],
      visits: vs.length, seconds, sections, visitLog,
      requests: rs.map((r) => ({ id: r.id, kind: r.kind, createdAt: iso(r.created_at), details: r.details, name: r.name, phone: r.phone, listingId: r.listing_id })),
      score: engagementScore(vs.length, seconds, sections.length, rs.length),
    });
  }
  return rows.sort((a, b) => b.score - a.score || b.lastSeen.localeCompare(a.lastSeen));
}

import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { listing } from "@/lib/listing";
import { SECTIONS } from "@/lib/sections";
import { allow, fail, getVisitor, json, readBody, sameOrigin, str } from "@/lib/auth";

const known = new Set<string>(SECTIONS.map((s) => s[0]));

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  const v = await getVisitor();
  if (!v) return fail("Please sign in", 401);
  const b = await readBody(req);
  if (!b) return fail("Invalid request");

  const visitId = str(b.visitId, 64);
  if (!visitId) {
    // Reloads and new tabs within 30 minutes count as the same visit.
    const [recent] = await sql<{ id: string }>(
      `update om_visits set last_seen_at = now() where id = (
         select id from om_visits where lead_id = $1 and listing_id = $2 and last_seen_at > now() - interval '30 minutes'
         order by last_seen_at desc limit 1) returning id`,
      [v.leadId, listing.id],
    );
    if (recent) return json({ visitId: recent.id });
    if (!(await allow(`visit:${v.leadId}`, 50, 86400))) return fail("Too many visits", 429);
    const id = randomUUID();
    await sql("insert into om_visits (id, lead_id, listing_id) values ($1,$2,$3)", [id, v.leadId, listing.id]);
    return json({ visitId: id });
  }

  if (!(await allow(`track:${v.leadId}`, 600, 3600))) return fail("Slow down", 429);
  const owned = await sql("update om_visits set last_seen_at = now() where id = $1 and lead_id = $2 returning id", [visitId, v.leadId]);
  if (!owned.length) return fail("Unknown visit", 404);
  const times = (b.seconds && typeof b.seconds === "object" ? b.seconds : {}) as Record<string, unknown>;
  let budget = 120;
  for (const [section, raw] of Object.entries(times)) {
    if (!known.has(section) || typeof raw !== "number" || !Number.isFinite(raw)) continue;
    const secs = Math.min(Math.floor(raw), budget);
    if (secs <= 0) continue;
    budget -= secs;
    await sql(
      `insert into om_section_time (visit_id, section, seconds) values ($1,$2,$3)
       on conflict (visit_id, section) do update set seconds = om_section_time.seconds + excluded.seconds`,
      [visitId, section, secs],
    );
  }
  return json({ ok: true });
}

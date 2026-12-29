import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { listing } from "@/lib/listing";
import { allow, fail, getVisitor, json, readBody, sameOrigin, str } from "@/lib/auth";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  const v = await getVisitor();
  if (!v) return fail("Please sign in again", 401);
  const b = await readBody(req);
  if (!b) return fail("Invalid request");
  const kind = str(b.kind, 10);
  const details: Record<string, string> = {};
  const add = (k: string, max = 200) => {
    const val = str(b[k], max);
    if (val) details[k] = val;
  };
  add("company");
  add("notes", 1500);
  if (kind === "tour") {
    add("date", 10);
    add("time", 40);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(details.date ?? "")) return fail("Please choose a preferred date.");
  } else if (kind === "loi") {
    add("offerPrice", 30);
    add("financing", 60);
    add("closeDays", 10);
  } else if (kind !== "nda") return fail("Unknown request type");

  if (!(await allow(`request:${v.leadId}`, 10, 3600))) return fail("You've sent several requests. Please try again later.", 429);
  await sql(
    "insert into om_requests (id, lead_id, listing_id, kind, name, email, phone, details) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)",
    [randomUUID(), v.leadId, listing.id, kind, v.name, v.email, v.phone, JSON.stringify(details)],
  );
  return json({ ok: true });
}

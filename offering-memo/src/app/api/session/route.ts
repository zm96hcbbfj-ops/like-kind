import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { allow, clientKey, endSession, fail, json, readBody, sameOrigin, startVisitor, str, VISITOR_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  const b = await readBody(req);
  if (!b) return fail("Invalid request");
  const name = str(b.name, 120);
  const email = str(b.email, 200).toLowerCase();
  const phone = str(b.phone, 40);
  const digits = phone.replace(/\D/g, "").length;
  if (name.length < 2) return fail("Please enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("Please enter a valid email address.");
  if (digits < 10 || digits > 15 || !/^[\d\s()+.\-x]+$/i.test(phone)) return fail("Please enter a valid phone number.");
  if (!(await allow(`signin:${clientKey(req)}`, 20, 3600)) || !(await allow("signin:all", 500, 3600)))
    return fail("Too many sign-ins. Please try again later.", 429);

  const [lead] = await sql<{ id: string }>(
    `insert into om_leads (id, email, name, phone) values ($1,$2,$3,$4)
     on conflict (email) do update set email = excluded.email returning id`,
    [randomUUID(), email, name, phone],
  );
  await startVisitor({ leadId: lead.id, name, email, phone });
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  await endSession(VISITOR_COOKIE);
  return json({ ok: true });
}

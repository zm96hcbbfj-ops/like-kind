import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";

export const VISITOR_COOKIE = "om_visitor";
export const ADMIN_COOKIE = "om_admin";
export const VISITOR_DAYS = 365;
export const ADMIN_HOURS = 12;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export type Visitor = { leadId: string; name: string; email: string; phone: string };

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
export const fail = (error: string, status = 400) => json({ error }, status);

/** Rejects cross-site writes. Host headers are rewritten by some hosts, so rely on Sec-Fetch-Site. */
export function sameOrigin(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = req.headers.get("origin");
  return !!origin && origin !== "null";
}

export async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  const text = await req.text();
  if (text.length > 10000) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}
export const str = (v: unknown, max = 200) => (typeof v === "string" ? v.replace(/\0/g, "").trim().slice(0, max) : "");

export function clientKey(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  return sha(ip).slice(0, 24);
}

/** Returns true while the caller is within the limit. */
export async function allow(key: string, max: number, windowSeconds: number) {
  const [row] = await sql<{ count: number }>(
    `insert into om_rate_limits (key, count, reset_at) values ($1, 1, now() + ($2::int * interval '1 second'))
     on conflict (key) do update set
       count = case when om_rate_limits.reset_at < now() then 1 else om_rate_limits.count + 1 end,
       reset_at = case when om_rate_limits.reset_at < now() then excluded.reset_at else om_rate_limits.reset_at end
     returning count`,
    [key, windowSeconds],
  );
  if (Math.random() < 0.02) await sql("delete from om_rate_limits where reset_at < now()");
  return row.count <= max;
}

async function startSession(cookie: string, kind: string, seconds: number, v: Partial<Visitor> & { fingerprint?: string }) {
  const token = randomBytes(32).toString("base64url");
  await sql("delete from om_sessions where expires_at < now()");
  await sql(
    `insert into om_sessions (token_hash, kind, lead_id, name, phone, fingerprint, expires_at)
     values ($1,$2,$3,$4,$5,$6, now() + ($7::int * interval '1 second'))`,
    [sha(token), kind, v.leadId ?? null, v.name ?? "", v.phone ?? "", v.fingerprint ?? "", seconds],
  );
  (await cookies()).set(cookie, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: seconds,
    secure: process.env.NODE_ENV === "production",
  });
}

export const startVisitor = (v: Visitor) => startSession(VISITOR_COOKIE, "visitor", VISITOR_DAYS * 86400, v);

export async function getVisitor(): Promise<Visitor | null> {
  const token = (await cookies()).get(VISITOR_COOKIE)?.value;
  if (!token) return null;
  const [row] = await sql<Visitor>(
    `select s.lead_id as "leadId", s.name, l.email, s.phone from om_sessions s join om_leads l on l.id = s.lead_id
     where s.token_hash = $1 and s.kind = 'visitor' and s.expires_at > now()`,
    [sha(token)],
  );
  return row ?? null;
}

export async function endSession(cookie: string) {
  const jar = await cookies();
  const token = jar.get(cookie)?.value;
  if (token) await sql("delete from om_sessions where token_hash = $1", [sha(token)]);
  jar.delete(cookie);
}

// ---- Admin ----
const g = globalThis as unknown as { omDevPassword?: string };

/** ADMIN_PASSWORD. Only `next dev` falls back to a random per-run password printed in the terminal. */
export function adminPassword(): string | null {
  const set = process.env.ADMIN_PASSWORD;
  if (set) return set;
  if (process.env.NODE_ENV !== "development" || process.env.CURSOR_APP_ID) return null;
  if (!g.omDevPassword) {
    g.omDevPassword = randomBytes(9).toString("base64url");
    console.log(`\n[dev only] Temporary admin password: ${g.omDevPassword}\n`);
  }
  return g.omDevPassword;
}

export function checkAdminPassword(input: string) {
  const pw = adminPassword();
  return !!pw && timingSafeEqual(Buffer.from(sha(input)), Buffer.from(sha(pw)));
}
// Changing the password invalidates existing admin sessions.
const fingerprint = (pw: string) => createHmac("sha256", pw).update("om-admin-session").digest("hex");

export const startAdmin = () => startSession(ADMIN_COOKIE, "admin", ADMIN_HOURS * 3600, { fingerprint: fingerprint(adminPassword()!) });

export async function isAdmin() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const pw = adminPassword();
  if (!token || !pw) return false;
  const rows = await sql(
    "select 1 from om_sessions where token_hash = $1 and kind = 'admin' and fingerprint = $2 and expires_at > now()",
    [sha(token), fingerprint(pw)],
  );
  return rows.length > 0;
}

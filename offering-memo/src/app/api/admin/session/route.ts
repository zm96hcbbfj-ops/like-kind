import { ADMIN_COOKIE, adminPassword, allow, checkAdminPassword, clientKey, endSession, fail, json, readBody, sameOrigin, startAdmin } from "@/lib/auth";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  if (!adminPassword()) return fail("The admin password has not been set up yet.", 503);
  if (!(await allow(`admin:${clientKey(req)}`, 8, 900)) || !(await allow("admin:all", 60, 900)))
    return fail("Too many attempts. Try again in 15 minutes.", 429);
  const b = await readBody(req);
  if (typeof b?.password !== "string" || !checkAdminPassword(b.password)) return fail("Incorrect password.", 401);
  await startAdmin();
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  await endSession(ADMIN_COOKIE);
  return json({ ok: true });
}

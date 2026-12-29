import { sql } from "@/lib/db";
import { fail, isAdmin, json, readBody, sameOrigin, str } from "@/lib/auth";

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  if (!(await isAdmin())) return fail("Unauthorized", 401);
  const id = str((await readBody(req))?.id, 64);
  if (!id) return fail("Missing id");
  await sql("delete from om_leads where id = $1", [id]);
  return json({ ok: true });
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fail, getVisitor } from "@/lib/auth";
import { listing } from "@/lib/listing";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" };

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  if (!(await getVisitor())) return fail("Please sign in", 401);
  const { file } = await params;
  // Only files named in the listing can be served.
  const allowed = [...listing.photos.map((p) => p.file), ...listing.saleComps.map((c) => c.photo)];
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!allowed.includes(file) || !type || path.basename(file) !== file) return fail("Not found", 404);
  try {
    const data = await readFile(path.join(process.cwd(), "photos", file));
    return new Response(new Uint8Array(data), { headers: { "content-type": type, "cache-control": "private, max-age=3600" } });
  } catch {
    return fail("Not found", 404);
  }
}

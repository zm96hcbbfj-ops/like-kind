import { NextResponse } from "next/server";
import { updateAlert } from "@/lib/alerts";
import { requireViewer, privateHeaders } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;
  const alert = await updateAlert(viewer.ownerKey, id, {
    unread: typeof body.unread === "boolean" ? body.unread : undefined,
    saved: typeof body.saved === "boolean" ? body.saved : undefined,
    dismissed: typeof body.dismissed === "boolean" ? body.dismissed : undefined,
  });
  if (!alert) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }
  return NextResponse.json({ alert }, { headers: privateHeaders });
}

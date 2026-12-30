import { NextResponse } from "next/server";
import { requireViewer, privateHeaders } from "@/lib/auth";
import { deleteDeal, getDeal } from "@/lib/deals";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const deal = await getDeal(viewer.ownerKey, id);
  if (!deal) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }
  return NextResponse.json({ deal }, { headers: privateHeaders });
}

export async function DELETE(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const ok = await deleteDeal(viewer.ownerKey, id);
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }
  return new NextResponse(null, { status: 204, headers: privateHeaders });
}

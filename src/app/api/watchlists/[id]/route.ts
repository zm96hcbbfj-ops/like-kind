import { NextResponse } from "next/server";
import { requireViewer, privateHeaders } from "@/lib/auth";
import { rescoreClient } from "@/lib/alerts";
import { bodyToWatchlist } from "@/lib/parse-deal";
import { deleteWatchlist, getWatchlist, updateWatchlist } from "@/lib/watchlists";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const client = await getWatchlist(viewer.ownerKey, id);
  if (!client) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }
  return NextResponse.json({ client }, { headers: privateHeaders });
}

export async function PUT(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;
  const input = bodyToWatchlist(body);
  if (!input) {
    return NextResponse.json(
      { error: "Client name and a positive sale price are required." },
      { status: 400, headers: privateHeaders },
    );
  }
  const client = await updateWatchlist(viewer.ownerKey, id, input);
  if (!client) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }
  await rescoreClient(viewer.ownerKey, client);
  return NextResponse.json({ client }, { headers: privateHeaders });
}

export async function DELETE(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const ok = await deleteWatchlist(viewer.ownerKey, id);
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: privateHeaders });
  }
  return new NextResponse(null, { status: 204, headers: privateHeaders });
}

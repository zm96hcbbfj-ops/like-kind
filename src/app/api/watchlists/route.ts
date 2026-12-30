import { NextResponse } from "next/server";
import { requireViewer, privateHeaders } from "@/lib/auth";
import { ensureExampleDesk, listOwnerWatchlists, rememberDeskOwner } from "@/lib/desk";
import { bodyToWatchlist } from "@/lib/parse-deal";
import { createWatchlist } from "@/lib/watchlists";
import { rescoreClient } from "@/lib/alerts";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const clients = await listOwnerWatchlists(viewer.ownerKey);
  return NextResponse.json({ clients }, { headers: privateHeaders });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await rememberDeskOwner(viewer.ownerKey);
  await ensureExampleDesk(viewer.ownerKey);
  const body = (await request.json()) as Record<string, unknown>;
  const input = bodyToWatchlist(body);
  if (!input) {
    return NextResponse.json(
      { error: "Client name and a positive sale price are required." },
      { status: 400, headers: privateHeaders },
    );
  }
  const client = await createWatchlist(viewer.ownerKey, input);
  await rescoreClient(viewer.ownerKey, client);
  return NextResponse.json({ client }, { headers: privateHeaders });
}

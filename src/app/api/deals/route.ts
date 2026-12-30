import { NextResponse } from "next/server";
import { rescoreCandidate } from "@/lib/alerts";
import { requireViewer, privateHeaders } from "@/lib/auth";
import { dealToCandidate } from "@/lib/candidates";
import { listDeals, upsertDeal } from "@/lib/deals";
import { ensureExampleDesk, rememberDeskOwner } from "@/lib/desk";
import { bodyToDeal } from "@/lib/parse-deal";

const MAX_BATCH = 50;

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await rememberDeskOwner(viewer.ownerKey);
  await ensureExampleDesk(viewer.ownerKey);
  const deals = await listDeals(viewer.ownerKey);
  return NextResponse.json({ deals }, { headers: privateHeaders });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await rememberDeskOwner(viewer.ownerKey);
  const body = (await request.json()) as Record<string, unknown>;
  const rawItems = Array.isArray(body.deals) ? body.deals : [body];
  if (rawItems.length > MAX_BATCH) {
    return NextResponse.json(
      { error: `Upload at most ${MAX_BATCH} deals at a time.` },
      { status: 400, headers: privateHeaders },
    );
  }

  const results = [];
  for (const item of rawItems) {
    const input = bodyToDeal(item as Record<string, unknown>);
    if (!input) continue;
    if (Array.isArray(body.deals) && !input.source) input.source = "csv";
    const upserted = await upsertDeal(viewer.ownerKey, {
      ...input,
      source: input.source || (Array.isArray(body.deals) ? "csv" : "manual"),
    });
    if (upserted.created || upserted.changed) {
      await rescoreCandidate(viewer.ownerKey, dealToCandidate(upserted.deal));
    }
    results.push(upserted);
  }

  if (results.length === 0) {
    return NextResponse.json(
      { error: "Name and a positive asking price are required." },
      { status: 400, headers: privateHeaders },
    );
  }

  return NextResponse.json(
    {
      deals: results.map((r) => r.deal),
      created: results.filter((r) => r.created).length,
      updated: results.filter((r) => !r.created).length,
    },
    { headers: privateHeaders },
  );
}

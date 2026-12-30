import { NextResponse } from "next/server";
import { rescoreCandidate } from "@/lib/alerts";
import { dealToCandidate } from "@/lib/candidates";
import { upsertDeal } from "@/lib/deals";
import { resolveDeskOwner } from "@/lib/desk";
import { requireIngestSecret } from "@/lib/ingest-auth";
import { bodyToDeal } from "@/lib/parse-deal";

const MAX_BATCH = 50;
const headers = { "cache-control": "private, no-store" };

export async function POST(request: Request) {
  const denied = requireIngestSecret(request);
  if (denied) return denied;

  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON body required." }, { status: 400, headers });
  }

  const body = (parsed ?? {}) as Record<string, unknown>;
  const rawItems = Array.isArray(parsed)
    ? parsed
    : Array.isArray(body.deals)
      ? body.deals
      : [body];
  if (rawItems.length === 0 || rawItems.length > MAX_BATCH) {
    return NextResponse.json(
      { error: `Send 1 to ${MAX_BATCH} deals.` },
      { status: 400, headers },
    );
  }

  const ownerSub = await resolveDeskOwner();
  const ingested = [];
  const skipped: string[] = [];

  for (const item of rawItems) {
    const input = bodyToDeal((item ?? {}) as Record<string, unknown>);
    if (!input) {
      skipped.push("Skipped a row missing name or asking price.");
      continue;
    }
    const upserted = await upsertDeal(ownerSub, {
      ...input,
      source: input.source || "scanner",
    });
    const matches =
      upserted.created || upserted.changed
        ? await rescoreCandidate(ownerSub, dealToCandidate(upserted.deal))
        : [];
    ingested.push({
      id: upserted.deal.id,
      name: upserted.deal.name,
      address_key: upserted.deal.address_key,
      created: upserted.created,
      changed: upserted.changed,
      matchCount: matches.filter((m) => !m.dismissed).length,
    });
  }

  return NextResponse.json(
    { ingested, skipped, ownerBound: ownerSub !== "desk:pending" },
    { headers },
  );
}

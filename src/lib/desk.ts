import { rescoreCandidate, rescoreClient } from "@/lib/alerts";
import { dealToCandidate } from "@/lib/candidates";
import { sql } from "@/lib/db";
import { listDeals, upsertDeal } from "@/lib/deals";
import { EXAMPLE_CLIENT, EXAMPLE_DEALS } from "@/lib/seed-watch";
import { countWatchlists, createWatchlist, listWatchlists } from "@/lib/watchlists";

const PENDING_OWNER = "desk:pending";

export async function rememberDeskOwner(ownerSub: string): Promise<void> {
  await sql(
    `insert into desk_owners (owner_sub) values ($1) on conflict (owner_sub) do nothing`,
    [ownerSub],
  );
  await claimPending(ownerSub);
}

async function claimPending(ownerSub: string): Promise<void> {
  if (ownerSub === PENDING_OWNER) return;
  await sql(`update watchlist_clients set owner_sub = $1 where owner_sub = $2`, [
    ownerSub,
    PENDING_OWNER,
  ]);
  await sql(`update deals set owner_sub = $1 where owner_sub = $2`, [
    ownerSub,
    PENDING_OWNER,
  ]);
  await sql(`update deal_alerts set owner_sub = $1 where owner_sub = $2`, [
    ownerSub,
    PENDING_OWNER,
  ]);
}

export async function resolveDeskOwner(): Promise<string> {
  const rows = await sql<{ owner_sub: string }>(
    `select owner_sub from desk_owners order by created_at asc limit 1`,
  );
  return rows[0]?.owner_sub ?? PENDING_OWNER;
}

export async function ensureExampleDesk(ownerSub: string): Promise<void> {
  await rememberDeskOwner(ownerSub);
  const existing = await countWatchlists(ownerSub);
  if (existing > 0) return;
  const client = await createWatchlist(ownerSub, EXAMPLE_CLIENT);
  for (const deal of EXAMPLE_DEALS) {
    await upsertDeal(ownerSub, deal);
  }
  const deals = await listDeals(ownerSub);
  for (const deal of deals) {
    await rescoreCandidate(ownerSub, dealToCandidate(deal));
  }
  await rescoreClient(ownerSub, client);
}

export async function listOwnerWatchlists(ownerSub: string) {
  await ensureExampleDesk(ownerSub);
  return listWatchlists(ownerSub);
}

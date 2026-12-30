import { randomUUID } from "node:crypto";
import { dealToCandidate, propertyToCandidate } from "@/lib/candidates";
import { sql } from "@/lib/db";
import { listDeals } from "@/lib/deals";
import { asBool, parseJsonArray, toNullableNumber, toNumber } from "@/lib/json";
import { listProperties } from "@/lib/properties";
import type { Candidate, DealAlert, WatchlistClient } from "@/lib/types";
import { rankWatchlistMatches, scoreWatchlistCandidate } from "@/lib/watch-match";
import { listWatchlists } from "@/lib/watchlists";

function mapRow(row: Record<string, unknown>): DealAlert {
  return {
    id: String(row.id),
    owner_sub: String(row.owner_sub),
    client_id: String(row.client_id),
    deal_id: row.deal_id ? String(row.deal_id) : null,
    property_id: row.property_id ? String(row.property_id) : null,
    candidate_key: String(row.candidate_key),
    score: toNumber(row.score),
    reasons: parseJsonArray(row.reasons),
    warnings: parseJsonArray(row.warnings),
    unread: asBool(row.unread),
    saved: asBool(row.saved),
    dismissed: asBool(row.dismissed),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    client_name: row.client_name ? String(row.client_name) : undefined,
    candidate_name: row.candidate_name ? String(row.candidate_name) : undefined,
    candidate_city: row.candidate_city ? String(row.candidate_city) : undefined,
    candidate_state: row.candidate_state ? String(row.candidate_state) : undefined,
    asking_price: toNullableNumber(row.asking_price),
    units: toNullableNumber(row.units),
    cap_rate: toNullableNumber(row.cap_rate),
    market_status: row.market_status ? String(row.market_status) : null,
    source: row.source ? String(row.source) : null,
    url: row.url ? String(row.url) : null,
    is_example: asBool(row.is_example),
  };
}

export async function listCandidates(ownerSub: string): Promise<Candidate[]> {
  const [deals, properties] = await Promise.all([
    listDeals(ownerSub),
    listProperties(ownerSub),
  ]);
  const activeDeals = deals.filter((d) => d.status !== "archived");
  const book = properties.filter(
    (p) => p.status !== "sold" && p.status !== "archived",
  );
  return [...activeDeals.map(dealToCandidate), ...book.map(propertyToCandidate)];
}

async function upsertAlert(args: {
  ownerSub: string;
  clientId: string;
  candidate: Candidate;
  score: number;
  reasons: string[];
  warnings: string[];
  markUnread: boolean;
}): Promise<DealAlert> {
  const existing = await sql<Record<string, unknown>>(
    `select * from deal_alerts where owner_sub = $1 and client_id = $2 and candidate_key = $3 limit 1`,
    [args.ownerSub, args.clientId, args.candidate.key],
  );
  if (existing[0]) {
    const current = mapRow(existing[0]);
    const rows = await sql<Record<string, unknown>>(
      `update deal_alerts set
        score = $4, reasons = $5::jsonb, warnings = $6::jsonb,
        unread = $7, dismissed = case when $8 then dismissed else false end,
        deal_id = $9, property_id = $10, updated_at = now()
      where owner_sub = $1 and client_id = $2 and candidate_key = $3
      returning *`,
      [
        args.ownerSub,
        args.clientId,
        args.candidate.key,
        args.score,
        JSON.stringify(args.reasons),
        JSON.stringify(args.warnings),
        current.dismissed ? current.unread : args.markUnread || current.unread,
        current.saved,
        args.candidate.kind === "deal" ? args.candidate.id : null,
        args.candidate.kind === "property" ? args.candidate.id : null,
      ],
    );
    return mapRow(rows[0]);
  }

  const rows = await sql<Record<string, unknown>>(
    `insert into deal_alerts (
      id, owner_sub, client_id, deal_id, property_id, candidate_key,
      score, reasons, warnings, unread, saved, dismissed
    ) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,true,false,false)
    returning *`,
    [
      randomUUID(),
      args.ownerSub,
      args.clientId,
      args.candidate.kind === "deal" ? args.candidate.id : null,
      args.candidate.kind === "property" ? args.candidate.id : null,
      args.candidate.key,
      args.score,
      JSON.stringify(args.reasons),
      JSON.stringify(args.warnings),
    ],
  );
  return mapRow(rows[0]);
}

export async function rescoreCandidate(
  ownerSub: string,
  candidate: Candidate,
): Promise<DealAlert[]> {
  const clients = await listWatchlists(ownerSub);
  const created: DealAlert[] = [];
  for (const client of clients) {
    const match = scoreWatchlistCandidate(client, candidate);
    if (!match) {
      await sql(
        `update deal_alerts set dismissed = true, unread = false, updated_at = now()
         where owner_sub = $1 and client_id = $2 and candidate_key = $3 and saved = false`,
        [ownerSub, client.id, candidate.key],
      );
      continue;
    }
    created.push(
      await upsertAlert({
        ownerSub,
        clientId: client.id,
        candidate,
        score: match.score,
        reasons: match.reasons,
        warnings: match.warnings,
        markUnread: true,
      }),
    );
  }
  return created;
}

export async function rescoreClient(
  ownerSub: string,
  client: WatchlistClient,
): Promise<void> {
  const candidates = await listCandidates(ownerSub);
  const matches = rankWatchlistMatches(client, candidates);
  const matchedKeys = new Set(matches.map((m) => m.candidate.key));
  for (const match of matches) {
    await upsertAlert({
      ownerSub,
      clientId: client.id,
      candidate: match.candidate,
      score: match.score,
      reasons: match.reasons,
      warnings: match.warnings,
      markUnread: true,
    });
  }
  const existing = await sql<{ candidate_key: string; saved: boolean }>(
    `select candidate_key, saved from deal_alerts where owner_sub = $1 and client_id = $2`,
    [ownerSub, client.id],
  );
  for (const row of existing) {
    if (!matchedKeys.has(row.candidate_key) && !asBool(row.saved)) {
      await sql(
        `update deal_alerts set dismissed = true, unread = false, updated_at = now()
         where owner_sub = $1 and client_id = $2 and candidate_key = $3`,
        [ownerSub, client.id, row.candidate_key],
      );
    }
  }
}

export async function listAlerts(
  ownerSub: string,
  opts: { unreadOnly?: boolean; includeDismissed?: boolean; savedOnly?: boolean } = {},
): Promise<DealAlert[]> {
  const rows = await sql<Record<string, unknown>>(
    `select
        a.*,
        c.name as client_name,
        c.is_example as is_example,
        coalesce(d.name, p.name) as candidate_name,
        coalesce(d.city, p.city) as candidate_city,
        coalesce(d.state, p.state) as candidate_state,
        coalesce(d.asking_price, p.valuation_amount) as asking_price,
        coalesce(d.units, p.units) as units,
        coalesce(d.cap_rate, p.cap_rate) as cap_rate,
        coalesce(d.market_status, p.status) as market_status,
        coalesce(d.source, p.source) as source,
        coalesce(d.url, p.listing_url) as url
     from deal_alerts a
     join watchlist_clients c on c.id = a.client_id
     left join deals d on d.id = a.deal_id
     left join properties p on p.id = a.property_id
     where a.owner_sub = $1
       and ($2::boolean = false or a.unread = true)
       and ($3::boolean = true or a.dismissed = false)
       and ($4::boolean = false or a.saved = true)
     order by a.unread desc, a.updated_at desc`,
    [
      ownerSub,
      Boolean(opts.unreadOnly),
      Boolean(opts.includeDismissed),
      Boolean(opts.savedOnly),
    ],
  );
  return rows.map(mapRow);
}

export async function updateAlert(
  ownerSub: string,
  id: string,
  patch: { unread?: boolean; saved?: boolean; dismissed?: boolean },
): Promise<DealAlert | null> {
  const rows = await sql<Record<string, unknown>>(
    `update deal_alerts set
      unread = coalesce($3, unread),
      saved = coalesce($4, saved),
      dismissed = coalesce($5, dismissed),
      updated_at = now()
     where owner_sub = $1 and id = $2
     returning *`,
    [
      ownerSub,
      id,
      patch.unread ?? null,
      patch.saved ?? null,
      patch.dismissed ?? null,
    ],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function unreadAlertCount(ownerSub: string): Promise<number> {
  const rows = await sql<{ count: string | number }>(
    `select count(*)::int as count from deal_alerts
     where owner_sub = $1 and unread = true and dismissed = false`,
    [ownerSub],
  );
  return Number(rows[0]?.count ?? 0);
}

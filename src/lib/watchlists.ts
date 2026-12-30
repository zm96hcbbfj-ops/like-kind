import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { asBool, formatDate, parseJsonArray, toNullableNumber, toNumber } from "@/lib/json";
import type { WatchlistClient, WatchlistClientInput } from "@/lib/types";

function mapRow(row: Record<string, unknown>): WatchlistClient {
  return {
    id: String(row.id),
    owner_sub: String(row.owner_sub),
    name: String(row.name),
    is_example: asBool(row.is_example),
    relinquished_name: String(row.relinquished_name ?? ""),
    relinquished_address: String(row.relinquished_address ?? ""),
    relinquished_city: String(row.relinquished_city ?? ""),
    relinquished_state: String(row.relinquished_state ?? ""),
    relinquished_zip: String(row.relinquished_zip ?? ""),
    property_type: String(row.property_type ?? "multifamily"),
    sale_price: toNumber(row.sale_price),
    loan_balance: toNumber(row.loan_balance),
    noi_annual: toNullableNumber(row.noi_annual),
    units: toNullableNumber(row.units),
    cost_basis: toNullableNumber(row.cost_basis),
    sale_closed_on: formatDate(row.sale_closed_on),
    property_types: parseJsonArray(row.property_types),
    markets: parseJsonArray(row.markets),
    price_min: toNullableNumber(row.price_min),
    price_max: toNullableNumber(row.price_max),
    units_min: toNullableNumber(row.units_min),
    units_max: toNullableNumber(row.units_max),
    min_cap_rate: toNullableNumber(row.min_cap_rate),
    max_price_per_unit: toNullableNumber(row.max_price_per_unit),
    target_cash_on_cash: toNullableNumber(row.target_cash_on_cash),
    target_roe: toNullableNumber(row.target_roe),
    debt_needed: toNullableNumber(row.debt_needed),
    notes: String(row.notes ?? ""),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function listWatchlists(ownerSub: string): Promise<WatchlistClient[]> {
  const rows = await sql<Record<string, unknown>>(
    `select * from watchlist_clients where owner_sub = $1 order by updated_at desc`,
    [ownerSub],
  );
  return rows.map(mapRow);
}

export async function getWatchlist(
  ownerSub: string,
  id: string,
): Promise<WatchlistClient | null> {
  const rows = await sql<Record<string, unknown>>(
    `select * from watchlist_clients where owner_sub = $1 and id = $2 limit 1`,
    [ownerSub, id],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function countWatchlists(ownerSub: string): Promise<number> {
  const rows = await sql<{ count: string | number }>(
    `select count(*)::int as count from watchlist_clients where owner_sub = $1`,
    [ownerSub],
  );
  return Number(rows[0]?.count ?? 0);
}

function values(ownerSub: string, id: string, input: WatchlistClientInput) {
  return [
    id,
    ownerSub,
    input.name.trim(),
    Boolean(input.is_example),
    input.relinquished_name?.trim() ?? "",
    input.relinquished_address?.trim() ?? "",
    input.relinquished_city?.trim() ?? "",
    input.relinquished_state?.trim().toUpperCase() ?? "",
    input.relinquished_zip?.trim() ?? "",
    input.property_type?.trim().toLowerCase() || "multifamily",
    input.sale_price,
    input.loan_balance ?? 0,
    input.noi_annual ?? null,
    input.units ?? null,
    input.cost_basis ?? null,
    input.sale_closed_on || null,
    JSON.stringify(input.property_types ?? []),
    JSON.stringify(input.markets ?? []),
    input.price_min ?? null,
    input.price_max ?? null,
    input.units_min ?? null,
    input.units_max ?? null,
    input.min_cap_rate ?? null,
    input.max_price_per_unit ?? null,
    input.target_cash_on_cash ?? null,
    input.target_roe ?? null,
    input.debt_needed ?? null,
    input.notes?.trim() ?? "",
  ];
}

export async function createWatchlist(
  ownerSub: string,
  input: WatchlistClientInput,
): Promise<WatchlistClient> {
  const id = randomUUID();
  const rows = await sql<Record<string, unknown>>(
    `insert into watchlist_clients (
      id, owner_sub, name, is_example, relinquished_name, relinquished_address,
      relinquished_city, relinquished_state, relinquished_zip, property_type,
      sale_price, loan_balance, noi_annual, units, cost_basis, sale_closed_on,
      property_types, markets, price_min, price_max, units_min, units_max,
      min_cap_rate, max_price_per_unit, target_cash_on_cash, target_roe,
      debt_needed, notes
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
      $11,$12,$13,$14,$15,$16,
      $17::jsonb,$18::jsonb,$19,$20,$21,$22,
      $23,$24,$25,$26,$27,$28
    ) returning *`,
    values(ownerSub, id, input),
  );
  return mapRow(rows[0]);
}

export async function updateWatchlist(
  ownerSub: string,
  id: string,
  input: WatchlistClientInput,
): Promise<WatchlistClient | null> {
  const existing = await getWatchlist(ownerSub, id);
  if (!existing) return null;
  const fields = values(ownerSub, id, { ...input, is_example: existing.is_example });
  const rows = await sql<Record<string, unknown>>(
    `update watchlist_clients set
      name = $3, is_example = $4, relinquished_name = $5, relinquished_address = $6,
      relinquished_city = $7, relinquished_state = $8, relinquished_zip = $9, property_type = $10,
      sale_price = $11, loan_balance = $12, noi_annual = $13, units = $14, cost_basis = $15,
      sale_closed_on = $16, property_types = $17::jsonb, markets = $18::jsonb,
      price_min = $19, price_max = $20, units_min = $21, units_max = $22,
      min_cap_rate = $23, max_price_per_unit = $24, target_cash_on_cash = $25, target_roe = $26,
      debt_needed = $27, notes = $28, updated_at = now()
    where owner_sub = $1 and id = $2
    returning *`,
    [ownerSub, id, ...fields.slice(2)],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function deleteWatchlist(ownerSub: string, id: string): Promise<boolean> {
  await sql(`delete from deal_alerts where owner_sub = $1 and client_id = $2`, [ownerSub, id]);
  const rows = await sql<{ id: string }>(
    `delete from watchlist_clients where owner_sub = $1 and id = $2 returning id`,
    [ownerSub, id],
  );
  return rows.length > 0;
}

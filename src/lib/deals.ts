import { randomUUID } from "node:crypto";
import { addressKey, safeHttpUrl } from "@/lib/address";
import { sql } from "@/lib/db";
import { formatDate, toNullableNumber, toNumber } from "@/lib/json";
import type { Deal, DealInput } from "@/lib/types";

function mapRow(row: Record<string, unknown>): Deal {
  return {
    id: String(row.id),
    owner_sub: String(row.owner_sub),
    name: String(row.name),
    address: String(row.address ?? ""),
    city: String(row.city ?? ""),
    state: String(row.state ?? ""),
    zip: String(row.zip ?? ""),
    address_key: String(row.address_key ?? ""),
    property_type: String(row.property_type ?? "multifamily"),
    asking_price: toNumber(row.asking_price),
    units: toNullableNumber(row.units),
    cap_rate: toNullableNumber(row.cap_rate),
    noi_annual: toNullableNumber(row.noi_annual),
    rents_annual: toNullableNumber(row.rents_annual),
    debt_balance: toNullableNumber(row.debt_balance),
    source: String(row.source ?? "manual"),
    url: String(row.url ?? ""),
    found_at: formatDate(row.found_at),
    market_status: String(row.market_status ?? "on_market"),
    notes: String(row.notes ?? ""),
    status: String(row.status ?? "active"),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function deriveCap(input: DealInput): number | null {
  if (input.cap_rate != null) return input.cap_rate;
  if (input.noi_annual != null && input.asking_price > 0) {
    return (input.noi_annual / input.asking_price) * 100;
  }
  return null;
}

function keyFor(input: DealInput): string {
  return addressKey({
    address: input.address,
    city: input.city,
    state: input.state,
    zip: input.zip,
    name: input.name,
  });
}

export async function listDeals(ownerSub: string): Promise<Deal[]> {
  const rows = await sql<Record<string, unknown>>(
    `select * from deals where owner_sub = $1 order by updated_at desc, created_at desc`,
    [ownerSub],
  );
  return rows.map(mapRow);
}

export async function getDeal(ownerSub: string, id: string): Promise<Deal | null> {
  const rows = await sql<Record<string, unknown>>(
    `select * from deals where owner_sub = $1 and id = $2 limit 1`,
    [ownerSub, id],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function findDealByAddress(
  ownerSub: string,
  input: DealInput,
): Promise<Deal | null> {
  const rows = await sql<Record<string, unknown>>(
    `select * from deals where owner_sub = $1 and address_key = $2 limit 1`,
    [ownerSub, keyFor(input)],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function upsertDeal(
  ownerSub: string,
  input: DealInput,
): Promise<{ deal: Deal; created: boolean; changed: boolean }> {
  const existing = await findDealByAddress(ownerSub, input);
  const cap = deriveCap(input);
  const payload = [
    input.name.trim(),
    input.address?.trim() ?? "",
    input.city?.trim() ?? "",
    input.state?.trim().toUpperCase() ?? "",
    input.zip?.trim() ?? "",
    keyFor(input),
    input.property_type?.trim().toLowerCase() || "multifamily",
    input.asking_price,
    input.units ?? null,
    cap,
    input.noi_annual ?? null,
    input.rents_annual ?? null,
    input.debt_balance ?? null,
    input.source?.trim() || "manual",
    safeHttpUrl(input.url),
    input.found_at || new Date().toISOString().slice(0, 10),
    input.market_status === "off_market" ? "off_market" : "on_market",
    input.notes?.trim() ?? "",
    input.status?.trim() || "active",
  ];

  if (!existing) {
    const id = randomUUID();
    const rows = await sql<Record<string, unknown>>(
      `insert into deals (
        id, owner_sub, name, address, city, state, zip, address_key, property_type,
        asking_price, units, cap_rate, noi_annual, rents_annual, debt_balance,
        source, url, found_at, market_status, notes, status
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,
        $10,$11,$12,$13,$14,$15,
        $16,$17,$18,$19,$20,$21
      ) returning *`,
      [id, ownerSub, ...payload],
    );
    return { deal: mapRow(rows[0]), created: true, changed: true };
  }

  const rows = await sql<Record<string, unknown>>(
    `update deals set
      name = $3, address = $4, city = $5, state = $6, zip = $7, address_key = $8,
      property_type = $9, asking_price = $10, units = $11, cap_rate = $12, noi_annual = $13,
      rents_annual = $14, debt_balance = $15, source = $16, url = $17, found_at = $18,
      market_status = $19, notes = $20, status = $21, updated_at = now()
    where owner_sub = $1 and id = $2
    returning *`,
    [ownerSub, existing.id, ...payload],
  );
  const deal = mapRow(rows[0]);
  const changed =
    existing.asking_price !== deal.asking_price ||
    existing.noi_annual !== deal.noi_annual ||
    existing.cap_rate !== deal.cap_rate ||
    existing.units !== deal.units ||
    existing.market_status !== deal.market_status ||
    existing.status !== deal.status;
  return { deal, created: false, changed };
}

export async function deleteDeal(ownerSub: string, id: string): Promise<boolean> {
  await sql(`delete from deal_alerts where owner_sub = $1 and deal_id = $2`, [ownerSub, id]);
  const rows = await sql<{ id: string }>(
    `delete from deals where owner_sub = $1 and id = $2 returning id`,
    [ownerSub, id],
  );
  return rows.length > 0;
}

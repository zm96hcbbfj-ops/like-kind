import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import type { Property, PropertyInput } from "@/lib/types";

function toNumber(value: unknown): number {
  return Number(value);
}

function toNullableNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function formatDate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return raw.slice(0, 10);
}

function mapRow(row: Record<string, unknown>): Property {
  return {
    id: String(row.id),
    owner_sub: String(row.owner_sub),
    name: String(row.name),
    address: String(row.address ?? ""),
    city: String(row.city ?? ""),
    state: String(row.state ?? ""),
    zip: String(row.zip ?? ""),
    property_type: String(row.property_type),
    valuation_amount: toNumber(row.valuation_amount),
    valuation_date: formatDate(row.valuation_date),
    noi_annual: toNullableNumber(row.noi_annual),
    cap_rate: toNullableNumber(row.cap_rate),
    debt_balance: toNumber(row.debt_balance ?? 0),
    equity_estimate: toNullableNumber(row.equity_estimate),
    square_feet: toNullableNumber(row.square_feet),
    occupancy_pct: toNullableNumber(row.occupancy_pct),
    year_built: toNullableNumber(row.year_built),
    units: toNullableNumber(row.units),
    listing_url: String(row.listing_url ?? ""),
    client_name: String(row.client_name ?? ""),
    notes: String(row.notes ?? ""),
    status: String(row.status ?? "inventory"),
    source: String(row.source ?? "manual"),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function deriveEquity(input: PropertyInput): number | null {
  if (input.equity_estimate != null) return input.equity_estimate;
  if (input.valuation_amount != null) {
    return Math.max(0, input.valuation_amount - (input.debt_balance ?? 0));
  }
  return null;
}

function deriveCap(input: PropertyInput): number | null {
  if (input.cap_rate != null) return input.cap_rate;
  if (input.noi_annual != null && input.valuation_amount > 0) {
    return (input.noi_annual / input.valuation_amount) * 100;
  }
  return null;
}

export async function listProperties(ownerSub: string): Promise<Property[]> {
  const rows = await sql<Record<string, unknown>>(
    `select * from properties
     where owner_sub = $1
     order by updated_at desc, created_at desc`,
    [ownerSub],
  );
  return rows.map(mapRow);
}

export async function getProperty(
  ownerSub: string,
  id: string,
): Promise<Property | null> {
  const rows = await sql<Record<string, unknown>>(
    `select * from properties where owner_sub = $1 and id = $2 limit 1`,
    [ownerSub, id],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function createProperty(
  ownerSub: string,
  input: PropertyInput,
): Promise<Property> {
  const id = randomUUID();
  const equity = deriveEquity(input);
  const cap = deriveCap(input);
  const rows = await sql<Record<string, unknown>>(
    `insert into properties (
      id, owner_sub, name, address, city, state, zip, property_type,
      valuation_amount, valuation_date, noi_annual, cap_rate, debt_balance,
      equity_estimate, square_feet, occupancy_pct, year_built, units, listing_url,
      client_name, notes, status, source
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,
      $14,$15,$16,$17,$18,$19,
      $20,$21,$22,$23
    ) returning *`,
    [
      id,
      ownerSub,
      input.name.trim(),
      input.address?.trim() ?? "",
      input.city?.trim() ?? "",
      input.state?.trim().toUpperCase() ?? "",
      input.zip?.trim() ?? "",
      input.property_type?.trim().toLowerCase() || "industrial",
      input.valuation_amount,
      input.valuation_date || null,
      input.noi_annual ?? null,
      cap,
      input.debt_balance ?? 0,
      equity,
      input.square_feet ?? null,
      input.occupancy_pct ?? null,
      input.year_built ?? null,
      input.units ?? null,
      input.listing_url?.trim() ?? "",
      input.client_name?.trim() ?? "",
      input.notes?.trim() ?? "",
      input.status?.trim() || "inventory",
      input.source?.trim() || "manual",
    ],
  );
  return mapRow(rows[0]);
}

export async function updateProperty(
  ownerSub: string,
  id: string,
  input: PropertyInput,
): Promise<Property | null> {
  const existing = await getProperty(ownerSub, id);
  if (!existing) return null;
  const equity = deriveEquity(input);
  const cap = deriveCap(input);
  const rows = await sql<Record<string, unknown>>(
    `update properties set
      name = $3,
      address = $4,
      city = $5,
      state = $6,
      zip = $7,
      property_type = $8,
      valuation_amount = $9,
      valuation_date = $10,
      noi_annual = $11,
      cap_rate = $12,
      debt_balance = $13,
      equity_estimate = $14,
      square_feet = $15,
      occupancy_pct = $16,
      year_built = $17,
      units = $18,
      listing_url = $19,
      client_name = $20,
      notes = $21,
      status = $22,
      source = $23,
      updated_at = now()
    where owner_sub = $1 and id = $2
    returning *`,
    [
      ownerSub,
      id,
      input.name.trim(),
      input.address?.trim() ?? "",
      input.city?.trim() ?? "",
      input.state?.trim().toUpperCase() ?? "",
      input.zip?.trim() ?? "",
      input.property_type?.trim().toLowerCase() || existing.property_type,
      input.valuation_amount,
      input.valuation_date || null,
      input.noi_annual ?? null,
      cap,
      input.debt_balance ?? 0,
      equity,
      input.square_feet ?? null,
      input.occupancy_pct ?? null,
      input.year_built ?? null,
      input.units ?? existing.units,
      input.listing_url?.trim() ?? existing.listing_url,
      input.client_name?.trim() ?? "",
      input.notes?.trim() ?? "",
      input.status?.trim() || existing.status,
      input.source?.trim() || existing.source,
    ],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function deleteProperty(
  ownerSub: string,
  id: string,
): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `delete from properties where owner_sub = $1 and id = $2 returning id`,
    [ownerSub, id],
  );
  return rows.length > 0;
}

export async function createManyProperties(
  ownerSub: string,
  inputs: PropertyInput[],
): Promise<Property[]> {
  const created: Property[] = [];
  for (const input of inputs) {
    created.push(await createProperty(ownerSub, input));
  }
  return created;
}

export async function countProperties(ownerSub: string): Promise<number> {
  const rows = await sql<{ count: string | number }>(
    `select count(*)::int as count from properties where owner_sub = $1`,
    [ownerSub],
  );
  return Number(rows[0]?.count ?? 0);
}

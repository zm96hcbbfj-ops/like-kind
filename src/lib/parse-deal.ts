import { parseMoney, parseOptionalNumber } from "@/lib/format";
import type { DealInput, WatchlistClientInput } from "@/lib/types";
import { parseJsonArray } from "@/lib/json";

export function bodyToDeal(body: Record<string, unknown>): DealInput | null {
  const name = String(body.name ?? "").trim();
  const asking_price = parseMoney(
    (body.asking_price ?? body.price ?? body.valuation_amount) as string | number | null,
  );
  if (!name || asking_price <= 0) return null;
  const market = String(body.market_status ?? body.status ?? "on_market")
    .toLowerCase()
    .replace(/[-\s]/g, "_");
  return {
    name,
    address: String(body.address ?? ""),
    city: String(body.city ?? ""),
    state: String(body.state ?? ""),
    zip: String(body.zip ?? ""),
    property_type: String(body.property_type ?? "multifamily"),
    asking_price,
    units: parseOptionalNumber(body.units as string | number | null),
    cap_rate: parseOptionalNumber(body.cap_rate as string | number | null),
    noi_annual: parseOptionalNumber(
      (body.noi_annual ?? body.noi) as string | number | null,
    ),
    rents_annual: parseOptionalNumber(
      (body.rents_annual ?? body.rents) as string | number | null,
    ),
    debt_balance: parseOptionalNumber(body.debt_balance as string | number | null),
    source: String(body.source ?? "manual"),
    url: String(body.url ?? body.listing_url ?? ""),
    found_at: body.found_at ? String(body.found_at).slice(0, 10) : null,
    market_status: market.includes("off") ? "off_market" : "on_market",
    notes: String(body.notes ?? ""),
    status: String(body.deal_status ?? "active"),
  };
}

export function bodyToWatchlist(
  body: Record<string, unknown>,
): WatchlistClientInput | null {
  const name = String(body.name ?? "").trim();
  const sale_price = parseMoney(body.sale_price as string | number | null);
  if (!name || sale_price <= 0) return null;
  return {
    name,
    relinquished_name: String(body.relinquished_name ?? ""),
    relinquished_address: String(body.relinquished_address ?? ""),
    relinquished_city: String(body.relinquished_city ?? ""),
    relinquished_state: String(body.relinquished_state ?? ""),
    relinquished_zip: String(body.relinquished_zip ?? ""),
    property_type: String(body.property_type ?? "multifamily"),
    sale_price,
    loan_balance: parseMoney(body.loan_balance as string | number | null),
    noi_annual: parseOptionalNumber(body.noi_annual as string | number | null),
    units: parseOptionalNumber(body.units as string | number | null),
    cost_basis: parseOptionalNumber(body.cost_basis as string | number | null),
    sale_closed_on: body.sale_closed_on
      ? String(body.sale_closed_on).slice(0, 10)
      : null,
    property_types: parseJsonArray(body.property_types),
    markets: parseJsonArray(body.markets),
    price_min: parseOptionalNumber(body.price_min as string | number | null),
    price_max: parseOptionalNumber(body.price_max as string | number | null),
    units_min: parseOptionalNumber(body.units_min as string | number | null),
    units_max: parseOptionalNumber(body.units_max as string | number | null),
    min_cap_rate: parseOptionalNumber(body.min_cap_rate as string | number | null),
    max_price_per_unit: parseOptionalNumber(
      body.max_price_per_unit as string | number | null,
    ),
    target_cash_on_cash: parseOptionalNumber(
      body.target_cash_on_cash as string | number | null,
    ),
    target_roe: parseOptionalNumber(body.target_roe as string | number | null),
    debt_needed: parseOptionalNumber(body.debt_needed as string | number | null),
    notes: String(body.notes ?? ""),
  };
}

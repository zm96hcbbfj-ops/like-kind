import { NextResponse } from "next/server";
import { requireViewer, privateHeaders } from "@/lib/auth";
import { parseMoney, parseOptionalNumber } from "@/lib/format";
import { rankExchangeMatches } from "@/lib/match";
import { listProperties } from "@/lib/properties";
import type { RelinquishedInput } from "@/lib/types";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const body = (await request.json()) as Record<string, unknown>;
  const sale_price = parseMoney(body.sale_price as string | number | null);
  if (sale_price <= 0) {
    return NextResponse.json(
      { error: "Sale price is required." },
      { status: 400, headers: privateHeaders },
    );
  }

  const debt_payoff = parseMoney(body.debt_payoff as string | number | null);
  const equity =
    parseOptionalNumber(body.equity as string | number | null) ??
    Math.max(0, sale_price - debt_payoff);

  const preferred_states = Array.isArray(body.preferred_states)
    ? (body.preferred_states as unknown[]).map(String)
    : String(body.preferred_states ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const preferred_types = Array.isArray(body.preferred_types)
    ? (body.preferred_types as unknown[]).map(String)
    : String(body.preferred_types ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const input: RelinquishedInput = {
    sale_price,
    debt_payoff,
    equity,
    property_type: body.property_type
      ? String(body.property_type)
      : undefined,
    preferred_states,
    preferred_types,
    min_cap_rate: parseOptionalNumber(
      body.min_cap_rate as string | number | null,
    ),
    max_value_premium_pct:
      parseOptionalNumber(body.max_value_premium_pct as string | number | null) ??
      40,
    exclude_id: body.exclude_id ? String(body.exclude_id) : null,
  };

  const properties = await listProperties(viewer.ownerKey);
  const matches = rankExchangeMatches(properties, input);

  return NextResponse.json(
    {
      input,
      matchCount: matches.length,
      matches,
      inventoryCount: properties.length,
    },
    { headers: privateHeaders },
  );
}

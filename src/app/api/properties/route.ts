import { NextResponse } from "next/server";
import { requireViewer, privateHeaders } from "@/lib/auth";
import { parseOptionalNumber, parseMoney } from "@/lib/format";
import {
  countProperties,
  createManyProperties,
  createProperty,
  listProperties,
} from "@/lib/properties";
import { SAMPLE_PROPERTIES } from "@/lib/seed";
import type { PropertyInput } from "@/lib/types";
import { rememberDeskOwner } from "@/lib/desk";
import { propertyToCandidate } from "@/lib/candidates";
import { rescoreCandidate } from "@/lib/alerts";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await rememberDeskOwner(viewer.ownerKey);

  const properties = await listProperties(viewer.ownerKey);
  return NextResponse.json(
    { properties, viewerName: viewer.identity.name },
    { headers: privateHeaders },
  );
}

function bodyToInput(body: Record<string, unknown>): PropertyInput | null {
  const name = String(body.name ?? "").trim();
  const valuation_amount = parseMoney(
    body.valuation_amount as string | number | null,
  );
  if (!name || valuation_amount <= 0) return null;
  return {
    name,
    address: String(body.address ?? ""),
    city: String(body.city ?? ""),
    state: String(body.state ?? ""),
    zip: String(body.zip ?? ""),
    property_type: String(body.property_type ?? "industrial"),
    valuation_amount,
    valuation_date: body.valuation_date
      ? String(body.valuation_date).slice(0, 10)
      : null,
    noi_annual: parseOptionalNumber(body.noi_annual as string | number | null),
    cap_rate: parseOptionalNumber(body.cap_rate as string | number | null),
    debt_balance: parseMoney(body.debt_balance as string | number | null),
    equity_estimate: parseOptionalNumber(
      body.equity_estimate as string | number | null,
    ),
    square_feet: parseOptionalNumber(body.square_feet as string | number | null),
    occupancy_pct: parseOptionalNumber(
      body.occupancy_pct as string | number | null,
    ),
    year_built: parseOptionalNumber(body.year_built as string | number | null),
    units: parseOptionalNumber(body.units as string | number | null),
    listing_url: String(body.listing_url ?? ""),
    client_name: String(body.client_name ?? ""),
    notes: String(body.notes ?? ""),
    status: String(body.status ?? "inventory"),
    source: String(body.source ?? "manual"),
  };
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await rememberDeskOwner(viewer.ownerKey);

  const body = (await request.json()) as Record<string, unknown>;

  if (body.action === "seed_sample") {
    const existing = await countProperties(viewer.ownerKey);
    if (existing > 0) {
      return NextResponse.json(
        { error: "Inventory already has properties; sample seed skipped." },
        { status: 409, headers: privateHeaders },
      );
    }
    const properties = await createManyProperties(
      viewer.ownerKey,
      SAMPLE_PROPERTIES,
    );
    for (const property of properties) {
      await rescoreCandidate(viewer.ownerKey, propertyToCandidate(property));
    }
    return NextResponse.json({ properties }, { headers: privateHeaders });
  }

  if (Array.isArray(body.properties)) {
    const inputs: PropertyInput[] = [];
    for (const item of body.properties) {
      const input = bodyToInput(item as Record<string, unknown>);
      if (input) inputs.push({ ...input, source: input.source || "csv" });
    }
    if (inputs.length === 0) {
      return NextResponse.json(
        { error: "No valid properties in upload." },
        { status: 400, headers: privateHeaders },
      );
    }
    const properties = await createManyProperties(viewer.ownerKey, inputs);
    for (const property of properties) {
      await rescoreCandidate(viewer.ownerKey, propertyToCandidate(property));
    }
    return NextResponse.json({ properties }, { headers: privateHeaders });
  }

  const input = bodyToInput(body);
  if (!input) {
    return NextResponse.json(
      { error: "Name and a positive valuation amount are required." },
      { status: 400, headers: privateHeaders },
    );
  }
  const property = await createProperty(viewer.ownerKey, input);
  await rescoreCandidate(viewer.ownerKey, propertyToCandidate(property));
  return NextResponse.json({ property }, { headers: privateHeaders });
}

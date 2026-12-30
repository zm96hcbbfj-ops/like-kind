import { NextResponse } from "next/server";
import { requireViewer, privateHeaders } from "@/lib/auth";
import { parseMoney, parseOptionalNumber } from "@/lib/format";
import {
  deleteProperty,
  getProperty,
  updateProperty,
} from "@/lib/properties";
import type { PropertyInput } from "@/lib/types";
import { propertyToCandidate } from "@/lib/candidates";
import { rescoreCandidate } from "@/lib/alerts";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const property = await getProperty(viewer.ownerKey, id);
  if (!property) {
    return NextResponse.json(
      { error: "Not found" },
      { status: 404, headers: privateHeaders },
    );
  }
  return NextResponse.json({ property }, { headers: privateHeaders });
}

export async function PUT(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim();
  const valuation_amount = parseMoney(
    body.valuation_amount as string | number | null,
  );
  if (!name || valuation_amount <= 0) {
    return NextResponse.json(
      { error: "Name and a positive valuation amount are required." },
      { status: 400, headers: privateHeaders },
    );
  }
  const input: PropertyInput = {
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
  const property = await updateProperty(viewer.ownerKey, id, input);
  if (!property) {
    return NextResponse.json(
      { error: "Not found" },
      { status: 404, headers: privateHeaders },
    );
  }
  await rescoreCandidate(viewer.ownerKey, propertyToCandidate(property));
  return NextResponse.json({ property }, { headers: privateHeaders });
}

export async function DELETE(request: Request, context: Ctx) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const ok = await deleteProperty(viewer.ownerKey, id);
  if (!ok) {
    return NextResponse.json(
      { error: "Not found" },
      { status: 404, headers: privateHeaders },
    );
  }
  return new NextResponse(null, { status: 204, headers: privateHeaders });
}

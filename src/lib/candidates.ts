import { propertyCapRate } from "@/lib/match";
import type { Candidate, Deal, Property } from "@/lib/types";

export function dealToCandidate(deal: Deal): Candidate {
  return {
    key: `deal:${deal.id}`,
    kind: "deal",
    id: deal.id,
    name: deal.name,
    address: deal.address,
    city: deal.city,
    state: deal.state,
    zip: deal.zip,
    property_type: deal.property_type,
    price: deal.asking_price,
    units: deal.units,
    cap_rate: deal.cap_rate,
    noi_annual: deal.noi_annual,
    debt_balance: deal.debt_balance,
    source: deal.source,
    url: deal.url,
    market_status: deal.market_status,
    is_example: deal.source === "example" || deal.name.startsWith("EXAMPLE"),
  };
}

export function propertyToCandidate(property: Property): Candidate {
  return {
    key: `property:${property.id}`,
    kind: "property",
    id: property.id,
    name: property.name,
    address: property.address,
    city: property.city,
    state: property.state,
    zip: property.zip,
    property_type: property.property_type,
    price: property.valuation_amount,
    units: property.units,
    cap_rate: propertyCapRate(property),
    noi_annual: property.noi_annual,
    debt_balance: property.debt_balance,
    source: property.source || "valuation book",
    url: property.listing_url,
    market_status: property.status === "listed" ? "on_market" : "off_market",
    is_example: property.source === "sample",
  };
}

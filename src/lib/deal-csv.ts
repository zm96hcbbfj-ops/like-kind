import { parseMoney, parseOptionalNumber } from "@/lib/format";
import type { DealInput } from "@/lib/types";

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      cells.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current);
  return cells.map((c) => c.trim());
}

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

const ALIASES: Record<string, keyof DealInput | "ignore"> = {
  name: "name",
  property_name: "name",
  address: "address",
  street: "address",
  city: "city",
  state: "state",
  zip: "zip",
  property_type: "property_type",
  type: "property_type",
  asking_price: "asking_price",
  price: "asking_price",
  value: "asking_price",
  units: "units",
  unit_count: "units",
  cap_rate: "cap_rate",
  cap: "cap_rate",
  noi_annual: "noi_annual",
  noi: "noi_annual",
  rents_annual: "rents_annual",
  rents: "rents_annual",
  debt_balance: "debt_balance",
  source: "source",
  url: "url",
  listing_url: "url",
  found_at: "found_at",
  date_found: "found_at",
  market_status: "market_status",
  status: "market_status",
  notes: "notes",
};

export function parseDealCsv(text: string): { deals: DealInput[]; errors: string[] } {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return { deals: [], errors: ["CSV needs a header row and at least one data row."] };
  }

  const headers = splitCsvLine(lines[0]).map(normalizeHeader);
  const mapped = headers.map((h) => ALIASES[h] ?? null);
  if (!mapped.includes("name") || !mapped.includes("asking_price")) {
    return {
      deals: [],
      errors: ["CSV must include name and asking_price (aliases like price / value work)."],
    };
  }

  const deals: DealInput[] = [];
  const errors: string[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const row: Partial<DealInput> = { source: "csv" };
    headers.forEach((_, idx) => {
      const key = mapped[idx];
      if (!key || key === "ignore") return;
      const raw = cells[idx] ?? "";
      switch (key) {
        case "asking_price":
        case "debt_balance":
          row[key] = parseMoney(raw);
          break;
        case "units":
        case "cap_rate":
        case "noi_annual":
        case "rents_annual":
          row[key] = parseOptionalNumber(raw);
          break;
        default:
          (row as Record<string, unknown>)[key] = raw;
      }
    });
    if (!row.name || !row.asking_price || row.asking_price <= 0) {
      errors.push(`Row ${i + 1}: skipped — needs a name and positive asking price.`);
      continue;
    }
    deals.push(row as DealInput);
  }
  return { deals, errors };
}

export const DEAL_CSV_TEMPLATE = `name,address,city,state,zip,property_type,asking_price,units,cap_rate,noi_annual,rents_annual,source,url,found_at,market_status,notes
EXAMPLE Pier View 18,200 Example Pier View,Oceanside,CA,92054,multifamily,7200000,18,5.5,396000,612000,csv,https://example.com/listing,2026-12-20,on_market,Sample row
`;

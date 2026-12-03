import { parseMoney, parseOptionalNumber } from "@/lib/format";
import type { PropertyInput } from "@/lib/types";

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

const ALIASES: Record<string, keyof PropertyInput | "ignore"> = {
  name: "name",
  property_name: "name",
  asset_name: "name",
  address: "address",
  street: "address",
  city: "city",
  state: "state",
  zip: "zip",
  zip_code: "zip",
  property_type: "property_type",
  type: "property_type",
  asset_class: "property_type",
  valuation_amount: "valuation_amount",
  value: "valuation_amount",
  valuation: "valuation_amount",
  estimated_value: "valuation_amount",
  sale_price: "valuation_amount",
  valuation_date: "valuation_date",
  date: "valuation_date",
  noi_annual: "noi_annual",
  noi: "noi_annual",
  net_operating_income: "noi_annual",
  cap_rate: "cap_rate",
  cap: "cap_rate",
  debt_balance: "debt_balance",
  debt: "debt_balance",
  loan_balance: "debt_balance",
  equity_estimate: "equity_estimate",
  equity: "equity_estimate",
  square_feet: "square_feet",
  sf: "square_feet",
  size_sf: "square_feet",
  occupancy_pct: "occupancy_pct",
  occupancy: "occupancy_pct",
  year_built: "year_built",
  built: "year_built",
  client_name: "client_name",
  client: "client_name",
  owner: "client_name",
  notes: "notes",
  status: "status",
};

export function parsePropertyCsv(text: string): {
  properties: PropertyInput[];
  errors: string[];
} {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      properties: [],
      errors: ["CSV needs a header row and at least one data row."],
    };
  }

  const headers = splitCsvLine(lines[0]).map(normalizeHeader);
  const mapped = headers.map((h) => ALIASES[h] ?? null);
  if (!mapped.includes("name") || !mapped.includes("valuation_amount")) {
    return {
      properties: [],
      errors: [
        "CSV must include name and valuation_amount (or aliases like property_name / value).",
      ],
    };
  }

  const properties: PropertyInput[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const row: Partial<PropertyInput> = { source: "csv" };
    headers.forEach((_, idx) => {
      const key = mapped[idx];
      if (!key || key === "ignore") return;
      const raw = cells[idx] ?? "";
      switch (key) {
        case "valuation_amount":
        case "debt_balance":
          row[key] = parseMoney(raw);
          break;
        case "noi_annual":
        case "cap_rate":
        case "equity_estimate":
        case "square_feet":
        case "occupancy_pct":
        case "year_built":
          row[key] = parseOptionalNumber(raw);
          break;
        default:
          (row as Record<string, unknown>)[key] = raw;
      }
    });

    if (!row.name || !row.valuation_amount || row.valuation_amount <= 0) {
      errors.push(`Row ${i + 1}: skipped — needs a name and positive valuation.`);
      continue;
    }
    properties.push(row as PropertyInput);
  }

  return { properties, errors };
}

export const CSV_TEMPLATE = `name,address,city,state,zip,property_type,valuation_amount,valuation_date,noi_annual,debt_balance,square_feet,occupancy_pct,year_built,client_name,notes,status
Harbor Logistics Center,4100 Dockside Way,Long Beach,CA,90802,industrial,18500000,2025-11-12,1017500,9200000,168000,97,2004,Pacific Crest Holdings,Last-mile industrial,inventory
`;

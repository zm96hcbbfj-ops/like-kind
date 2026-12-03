export const PROPERTY_TYPES = [
  "industrial",
  "multifamily",
  "office",
  "retail",
  "mixed-use",
  "self-storage",
  "hospitality",
  "medical",
  "land",
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_STATUSES = [
  "inventory",
  "listed",
  "under_contract",
  "sold",
  "archived",
] as const;

export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export type Property = {
  id: string;
  owner_sub: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  property_type: PropertyType | string;
  valuation_amount: number;
  valuation_date: string | null;
  noi_annual: number | null;
  cap_rate: number | null;
  debt_balance: number;
  equity_estimate: number | null;
  square_feet: number | null;
  occupancy_pct: number | null;
  year_built: number | null;
  client_name: string;
  notes: string;
  status: PropertyStatus | string;
  source: string;
  created_at: string;
  updated_at: string;
};

export type PropertyInput = {
  name: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  property_type?: string;
  valuation_amount: number;
  valuation_date?: string | null;
  noi_annual?: number | null;
  cap_rate?: number | null;
  debt_balance?: number;
  equity_estimate?: number | null;
  square_feet?: number | null;
  occupancy_pct?: number | null;
  year_built?: number | null;
  client_name?: string;
  notes?: string;
  status?: string;
  source?: string;
};

export type RelinquishedInput = {
  sale_price: number;
  debt_payoff: number;
  equity: number;
  property_type?: string;
  preferred_states?: string[];
  preferred_types?: string[];
  min_cap_rate?: number | null;
  max_value_premium_pct?: number;
  exclude_id?: string | null;
};

export type MatchFlags = {
  valueOk: boolean;
  equityOk: boolean;
  debtOk: boolean;
  typeMatch: boolean;
  stateMatch: boolean;
  capOk: boolean;
};

export type ExchangeMatch = {
  property: Property;
  score: number;
  valueDelta: number;
  equityDelta: number;
  debtDelta: number;
  boot: number;
  additionalCashNeeded: number;
  flags: MatchFlags;
  reasons: string[];
  warnings: string[];
};

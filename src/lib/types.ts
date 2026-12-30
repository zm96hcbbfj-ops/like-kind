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
  units: number | null;
  listing_url: string;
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
  units?: number | null;
  listing_url?: string;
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

export const MARKET_STATUSES = ["on_market", "off_market"] as const;
export type MarketStatus = (typeof MARKET_STATUSES)[number];

export type WatchlistClient = {
  id: string;
  owner_sub: string;
  name: string;
  is_example: boolean;
  relinquished_name: string;
  relinquished_address: string;
  relinquished_city: string;
  relinquished_state: string;
  relinquished_zip: string;
  property_type: string;
  sale_price: number;
  loan_balance: number;
  noi_annual: number | null;
  units: number | null;
  cost_basis: number | null;
  sale_closed_on: string | null;
  property_types: string[];
  markets: string[];
  price_min: number | null;
  price_max: number | null;
  units_min: number | null;
  units_max: number | null;
  min_cap_rate: number | null;
  max_price_per_unit: number | null;
  target_cash_on_cash: number | null;
  target_roe: number | null;
  debt_needed: number | null;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type WatchlistClientInput = {
  name: string;
  is_example?: boolean;
  relinquished_name?: string;
  relinquished_address?: string;
  relinquished_city?: string;
  relinquished_state?: string;
  relinquished_zip?: string;
  property_type?: string;
  sale_price: number;
  loan_balance?: number;
  noi_annual?: number | null;
  units?: number | null;
  cost_basis?: number | null;
  sale_closed_on?: string | null;
  property_types?: string[];
  markets?: string[];
  price_min?: number | null;
  price_max?: number | null;
  units_min?: number | null;
  units_max?: number | null;
  min_cap_rate?: number | null;
  max_price_per_unit?: number | null;
  target_cash_on_cash?: number | null;
  target_roe?: number | null;
  debt_needed?: number | null;
  notes?: string;
};

export type Deal = {
  id: string;
  owner_sub: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  address_key: string;
  property_type: string;
  asking_price: number;
  units: number | null;
  cap_rate: number | null;
  noi_annual: number | null;
  rents_annual: number | null;
  debt_balance: number | null;
  source: string;
  url: string;
  found_at: string | null;
  market_status: MarketStatus | string;
  notes: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type DealInput = {
  name: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  property_type?: string;
  asking_price: number;
  units?: number | null;
  cap_rate?: number | null;
  noi_annual?: number | null;
  rents_annual?: number | null;
  debt_balance?: number | null;
  source?: string;
  url?: string;
  found_at?: string | null;
  market_status?: string;
  notes?: string;
  status?: string;
};

export type DealAlert = {
  id: string;
  owner_sub: string;
  client_id: string;
  deal_id: string | null;
  property_id: string | null;
  candidate_key: string;
  score: number;
  reasons: string[];
  warnings: string[];
  unread: boolean;
  saved: boolean;
  dismissed: boolean;
  created_at: string;
  updated_at: string;
  client_name?: string;
  candidate_name?: string;
  candidate_city?: string;
  candidate_state?: string;
  asking_price?: number | null;
  units?: number | null;
  cap_rate?: number | null;
  market_status?: string | null;
  source?: string | null;
  url?: string | null;
  is_example?: boolean;
};

export type Candidate = {
  key: string;
  kind: "deal" | "property";
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  property_type: string;
  price: number;
  units: number | null;
  cap_rate: number | null;
  noi_annual: number | null;
  debt_balance: number | null;
  source: string;
  url: string;
  market_status: string;
  is_example: boolean;
};

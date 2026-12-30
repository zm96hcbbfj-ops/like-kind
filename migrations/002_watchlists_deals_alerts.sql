alter table properties add column if not exists units integer;
alter table properties add column if not exists listing_url text not null default '';

create table if not exists desk_owners (
  owner_sub text primary key,
  created_at timestamptz not null default now()
);

create table if not exists watchlist_clients (
  id text primary key,
  owner_sub text not null,
  name text not null,
  is_example boolean not null default false,
  relinquished_name text not null default '',
  relinquished_address text not null default '',
  relinquished_city text not null default '',
  relinquished_state text not null default '',
  relinquished_zip text not null default '',
  property_type text not null default 'multifamily',
  sale_price numeric(14, 2) not null,
  loan_balance numeric(14, 2) not null default 0,
  noi_annual numeric(14, 2),
  units integer,
  cost_basis numeric(14, 2),
  sale_closed_on date,
  property_types jsonb not null default '[]'::jsonb,
  markets jsonb not null default '[]'::jsonb,
  price_min numeric(14, 2),
  price_max numeric(14, 2),
  units_min integer,
  units_max integer,
  min_cap_rate numeric(8, 4),
  max_price_per_unit numeric(14, 2),
  target_cash_on_cash numeric(8, 4),
  target_roe numeric(8, 4),
  debt_needed numeric(14, 2),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists watchlist_clients_owner_idx on watchlist_clients (owner_sub);

create table if not exists deals (
  id text primary key,
  owner_sub text not null,
  name text not null,
  address text not null default '',
  city text not null default '',
  state text not null default '',
  zip text not null default '',
  address_key text not null,
  property_type text not null default 'multifamily',
  asking_price numeric(14, 2) not null,
  units integer,
  cap_rate numeric(8, 4),
  noi_annual numeric(14, 2),
  rents_annual numeric(14, 2),
  debt_balance numeric(14, 2),
  source text not null default 'manual',
  url text not null default '',
  found_at date,
  market_status text not null default 'on_market',
  notes text not null default '',
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists deals_owner_address_key_idx on deals (owner_sub, address_key);
create index if not exists deals_owner_idx on deals (owner_sub);

create table if not exists deal_alerts (
  id text primary key,
  owner_sub text not null,
  client_id text not null,
  deal_id text,
  property_id text,
  candidate_key text not null,
  score integer not null default 0,
  reasons jsonb not null default '[]'::jsonb,
  warnings jsonb not null default '[]'::jsonb,
  unread boolean not null default true,
  saved boolean not null default false,
  dismissed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists deal_alerts_client_candidate_idx
  on deal_alerts (owner_sub, client_id, candidate_key);
create index if not exists deal_alerts_owner_unread_idx
  on deal_alerts (owner_sub, unread, dismissed);

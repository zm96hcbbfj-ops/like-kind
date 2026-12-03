create table if not exists properties (
  id text primary key,
  owner_sub text not null,
  name text not null,
  address text not null default '',
  city text not null default '',
  state text not null default '',
  zip text not null default '',
  property_type text not null default 'industrial',
  valuation_amount numeric(14, 2) not null,
  valuation_date date,
  noi_annual numeric(14, 2),
  cap_rate numeric(8, 4),
  debt_balance numeric(14, 2) not null default 0,
  equity_estimate numeric(14, 2),
  square_feet numeric(14, 2),
  occupancy_pct numeric(6, 2),
  year_built integer,
  client_name text not null default '',
  notes text not null default '',
  status text not null default 'inventory',
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists properties_owner_sub_idx on properties (owner_sub);
create index if not exists properties_status_idx on properties (status);
create index if not exists properties_type_idx on properties (property_type);
create index if not exists properties_valuation_idx on properties (valuation_amount);

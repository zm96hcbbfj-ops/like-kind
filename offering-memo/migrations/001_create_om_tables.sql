create table if not exists om_leads (
  id text primary key,
  email text not null unique,
  name text not null,
  phone text not null,
  created_at timestamptz not null default now()
);

-- Each sign-in keeps the details entered on that device, so typing someone
-- else's email never reveals or overwrites their stored details.
create table if not exists om_sessions (
  token_hash text primary key,
  kind text not null,
  lead_id text references om_leads(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  fingerprint text not null default '',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists om_sessions_lead_idx on om_sessions (lead_id);

create table if not exists om_visits (
  id text primary key,
  lead_id text not null references om_leads(id) on delete cascade,
  listing_id text not null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists om_visits_lead_idx on om_visits (lead_id, listing_id);

create table if not exists om_section_time (
  visit_id text not null references om_visits(id) on delete cascade,
  section text not null,
  seconds integer not null default 0,
  primary key (visit_id, section)
);

create table if not exists om_requests (
  id text primary key,
  lead_id text not null references om_leads(id) on delete cascade,
  listing_id text not null,
  kind text not null,
  name text not null,
  email text not null,
  phone text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists om_requests_lead_idx on om_requests (lead_id);

create table if not exists om_rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);

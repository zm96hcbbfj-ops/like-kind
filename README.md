# LikeKind

1031 exchange desk for commercial real estate brokers.

Keep a valuation book, watch seller criteria around the clock, take in on- and off-market deals, and compare replacement cash flow against other uses of equity.

This is a financial-fit screening desk, not tax, legal, or investment advice. Confirm QI timing and structure with counsel.

## What it does

1. **Valuations** — store broker opinions of value / appraisals (manual entry or CSV).
2. **1031 Match** — given a sale price, debt payoff, and equity to reinvest, rank replacements from your book that trade equal or up and keep equity working.
3. **Watchlists** — save each seller with the relinquished property and replacement criteria.
4. **Deal intake** — add listings by hand, CSV, or the authenticated JSON ingest endpoint.
5. **Alerts** — every new or changed deal is scored against every watchlist.
6. **Analyze** — side-by-side NOI, debt service, cash flow, DSCR, cap rate, cash-on-cash, ROE, boot, and 5–10 year projections, plus other uses of equity.

LikeKind does not scrape CoStar or any listing service. An outside scanner can POST deals it found.

The first visit seeds one **example** watchlist client and sample deals. Those rows are labeled EXAMPLE DATA and use invented figures.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open http://127.0.0.1:3000 — on first visit, use **Load sample book** on Valuations to try matching immediately. Watchlists seeds the example seller automatically.

Uses in-memory / local PGlite when `DATABASE_URL` is unset. A Cursor-hosted publish gets Postgres via `cursor-app.json`.

Local ingest calls can use `LIKEKIND_INGEST_SECRET=dev-ingest-secret` when the env var is unset.

## CSV columns

Valuation book — required: `name`, `valuation_amount` (aliases like `property_name` / `value` accepted).

Optional: address, city, state, zip, property_type, valuation_date, noi_annual, debt_balance, equity_estimate, square_feet, occupancy_pct, year_built, units, client_name, notes, status.

Deal intake — required: `name`, `asking_price`. Optional: address, city, state, zip, property_type, units, cap_rate, noi_annual, rents_annual, source, url, found_at, market_status, notes. Deals de-dupe by normalized address.

## Scanner endpoints

The published app stays behind Grok Bot sign-in. A scheduled assistant needs:

1. Access through that private gate (a signed-in session, or an API key the owner has granted).
2. The ingest secret in `Authorization: Bearer …` or `X-LikeKind-Ingest-Secret`.

`LIKEKIND_INGEST_SECRET` is generated for the published app. Copy it from the Secrets card; it is not chosen by hand and is not stored in this repo.

Open LikeKind once after publish so the desk can bind the signed-in owner. Until then, ingest writes to a pending owner and the next signed-in visit claims those rows.

### POST `/api/ingest/deals`

Create or update deals. Same address updates the existing row, then rescoring runs.

```bash
curl -X POST "https://likekind.apps.grok.bot/api/ingest/deals" \
  -H "Authorization: Bearer $LIKEKIND_INGEST_SECRET" \
  -H "Content-Type: application/json" \
  -d '{
    "deals": [
      {
        "name": "Coast Hwy 16",
        "address": "123 Example Ave",
        "city": "Oceanside",
        "state": "CA",
        "zip": "92054",
        "property_type": "multifamily",
        "asking_price": 6400000,
        "units": 16,
        "cap_rate": 5.4,
        "noi_annual": 345600,
        "rents_annual": 528000,
        "source": "broker-email",
        "url": "https://example.com/listing/123",
        "found_at": "2026-12-30",
        "market_status": "off_market",
        "notes": "Off-market lead from listing agent"
      }
    ]
  }'
```

A single deal object is also accepted.

### GET `/api/ingest/matches`

Read new watchlist matches so the assistant can notify the broker. Defaults to unread, non-dismissed alerts. Pass `?unread=0` for every open match.

```bash
curl "https://likekind.apps.grok.bot/api/ingest/matches" \
  -H "Authorization: Bearer $LIKEKIND_INGEST_SECRET"
```

Email or push from the app is not required; the assistant reads this feed.

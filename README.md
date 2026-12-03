# LikeKind

1031 exchange desk for commercial real estate brokers.

Upload past property valuations, then match financially sensible replacement properties when a client is ready to sell into a like-kind exchange.

## What it does

1. **Valuations** — store broker opinions of value / appraisals (manual entry or CSV).
2. **1031 Match** — given a sale price, debt payoff, and equity to reinvest, rank replacements from your book that:
   - trade **equal or up** in value
   - flag equity boot vs. additional cash needed
   - check debt replacement and optional state / asset-class / cap-rate preferences

This is a financial-fit screening desk, not tax advice. Confirm QI timing and structure with counsel.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open http://127.0.0.1:3000 — on first visit, use **Load sample book** on Valuations to try matching immediately.

Uses in-memory PGlite when `DATABASE_URL` is unset. A Cursor-hosted publish gets Postgres via `cursor-app.json`.

## CSV columns

Required: `name`, `valuation_amount` (aliases like `property_name` / `value` accepted).

Optional: address, city, state, zip, property_type, valuation_date, noi_annual, debt_balance, equity_estimate, square_feet, occupancy_pct, year_built, client_name, notes, status.

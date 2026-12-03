# LikeKind

1031 exchange desk for commercial real estate brokers.

Upload past property valuations, then match financially sensible replacement properties when a client is ready to sell into a like-kind exchange.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

Uses in-memory PGlite when `DATABASE_URL` is unset. Published apps get Postgres via `cursor-app.json`.

## CSV columns

Required: `name`, `valuation_amount` (aliases like `property_name` / `value` accepted).

Optional: address, city, state, zip, property_type, valuation_date, noi_annual, debt_balance, equity_estimate, square_feet, occupancy_pct, year_built, client_name, notes, status.

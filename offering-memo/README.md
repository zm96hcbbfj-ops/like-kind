# Interactive Offering Memorandum

A gated, interactive replacement for a PDF multifamily offering memorandum. Visitors give their name, email and phone to view it, and the broker sees their engagement at `/admin`.

## Swap in a new listing

All property content lives in **`data/listing.json`**. The field types are in `src/lib/types.ts`.

1. Edit `data/listing.json`, or replace it with a file of the same shape.
2. Give the listing a new `id`. Visits and requests are stored per `id`, and `/admin` shows the current listing by default.
3. Set `"isExample": false` to remove the example labels.
4. Put photos in `photos/` and refer to them by file name. An `https://` URL also works. Files in `photos/` are served only to signed-in visitors.
5. For each place in `places`, set `"route": null`, then run `npm run routes` to save walking routes. Without a saved route the site shows a straight-line estimate.
6. Replace the sample contractors and set `"placeholder": false` to turn on their call and email buttons.
7. Run `npm test` to check for missing photos and duplicate IDs, then redeploy.

Notes on the data:

- `capRate` on sale comps and every field ending in `Pct` are percentages (`5.25` means 5.25%).
- Use `"currentRent": null` for a vacant unit. Totals, NOI, cap rate and the pro forma are calculated from the rent roll and `financials`.
- `places[].category` is `restaurant`, `transit` or `attraction`. `systems[].condition` is `Excellent`, `Good`, `Fair` or `Poor`.
- Dates are `YYYY-MM-DD` or `YYYY-MM`.
- New developments and council agenda items are entered by hand. An empty `council.items` list shows a "no upcoming votes" message, and an empty `adu.options` list hides the ADU section.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3100. Without `DATABASE_URL`, data is kept in an embedded database in `.pglite/`. Without `ADMIN_PASSWORD`, `npm run dev` prints a temporary admin password in the terminal when you open `/admin`.

`npm test`, `npm run lint` and `npm run build` check the project.

## Accounts and settings

| Need | What is used | Setup |
| --- | --- | --- |
| Admin page | `ADMIN_PASSWORD` | Required. Choose a long password. In production `/admin` stays locked until it is set. |
| Database | Postgres via `DATABASE_URL` | Created automatically when published on Grok Build. Elsewhere, use any Postgres host. `npm run build` applies migrations. |
| Maps | MapLibre, OpenFreeMap tiles, USGS aerial imagery, AWS terrain tiles | None. |
| Walking routes | FOSSGIS OSRM foot router, called only by `npm run routes` | None. Set `ROUTING_URL` to use another OSRM server. |

## How access and tracking work

- The server sends listing content only to browsers with a valid session cookie, which lasts one year.
- Email addresses are not verified. Signing in again with a known email on another device groups activity under the same lead, but never reveals or overwrites the details first entered.
- Reloads within 30 minutes count as one visit. Time is credited to the section in the middle of the screen while the tab is visible, and pauses after 3 minutes without input.
- Tour, NDA and LOI requests appear on `/admin`. No email notifications are sent.

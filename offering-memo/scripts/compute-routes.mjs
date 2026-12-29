// Fills in walking routes for places in data/listing.json that have none.
// Usage: npm run routes            (only missing routes)
//        npm run routes -- --all   (recompute every route)
import { readFile, writeFile } from "node:fs/promises";

const file = "data/listing.json";
const listing = JSON.parse(await readFile(file, "utf8"));
const all = process.argv.includes("--all");
const base = process.env.ROUTING_URL || "https://routing.openstreetmap.de/routed-foot/route/v1/foot";
const { lat, lng } = listing.property;

for (const place of listing.places) {
  if (place.route && !all) continue;
  const url = `${base}/${lng},${lat};${place.lng},${place.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url, { headers: { "user-agent": "offering-memo-template/1.0" } });
  const body = res.ok ? await res.json() : null;
  const route = body?.routes?.[0];
  if (!route) {
    console.error(`No route for ${place.name} (HTTP ${res.status})`);
    process.exitCode = 1;
    continue;
  }
  place.route = {
    distanceMeters: Math.round(route.distance),
    durationSeconds: Math.round(route.duration),
    path: route.geometry.coordinates.map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)]),
  };
  console.log(`${place.name}: ${place.route.distanceMeters} m`);
  await new Promise((r) => setTimeout(r, 1100)); // public server: at most 1 request/second
}

// Keep each coordinate pair on one line so the file stays readable.
const text = JSON.stringify(listing, null, 2).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]");
await writeFile(file, text + "\n");

// MapLibre loads its web worker from a URL, so serve it as a static file.
import { mkdir, copyFile } from "node:fs/promises";
await mkdir("public/maplibre", { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
  await copyFile(`node_modules/maplibre-gl/dist/${f}`, `public/maplibre/${f}`);
}

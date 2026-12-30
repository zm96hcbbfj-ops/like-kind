import { createHash, timingSafeEqual } from "node:crypto";

const LOCAL_FALLBACK = "dev-ingest-secret";

export function ingestSecret(): string | null {
  const fromEnv = process.env.LIKEKIND_INGEST_SECRET?.trim() ?? "";
  if (fromEnv) return fromEnv;
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (!published) return LOCAL_FALLBACK;
  return null;
}

export function requireIngestSecret(request: Request): Response | null {
  const expected = ingestSecret();
  if (!expected) {
    return Response.json(
      {
        error:
          "Ingest secret is not configured. Bind LIKEKIND_INGEST_SECRET for the published app.",
      },
      { status: 503, headers: { "cache-control": "private, no-store" } },
    );
  }

  const header = request.headers.get("authorization") ?? "";
  const bearer = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  const alt = request.headers.get("x-likekind-ingest-secret")?.trim() ?? "";
  const provided = bearer || alt;
  if (!provided || !secretsEqual(provided, expected)) {
    return Response.json(
      { error: "unauthorized" },
      { status: 401, headers: { "cache-control": "private, no-store" } },
    );
  }
  return null;
}

function secretsEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

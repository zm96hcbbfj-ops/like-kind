export function addressKey(parts: {
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  name?: string | null;
}): string {
  const street = normalizeToken(parts.address);
  const city = normalizeToken(parts.city);
  const state = normalizeToken(parts.state);
  const zip = normalizeToken(parts.zip).slice(0, 5);
  if (street) return [street, city, state, zip].filter(Boolean).join("|");
  const name = normalizeToken(parts.name);
  return ["name", name, city, state].filter(Boolean).join("|");
}

function normalizeToken(value: string | null | undefined): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function safeHttpUrl(raw: string | null | undefined): string {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return "";
  }
  return "";
}

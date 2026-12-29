export const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const usd2 = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const short = (n: number) => (Math.abs(n) >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : Math.abs(n) >= 1e3 ? `$${Math.round(n / 1e3)}K` : usd(n));
export const pct = (n: number, d = 2) => `${(n * 100).toFixed(d)}%`;
export const num = (n: number) => Math.round(n).toLocaleString("en-US");
export const miles = (m: number) => (m < 300 ? `${Math.round((m * 3.281) / 10) * 10} ft` : `${(m / 1609.34).toFixed(1)} mi`);
export const photo = (f: string) => (/^https:\/\//.test(f) ? f : `/api/photo/${encodeURIComponent(f)}`);
export const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;
export const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined);

/** Formats YYYY-MM or YYYY-MM-DD; any other text passes through. */
export function date(s: string) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s);
  if (!m) return s;
  return new Date(Date.UTC(+m[1], +m[2] - 1, m[3] ? +m[3] : 1)).toLocaleDateString("en-US", {
    timeZone: "UTC", month: "short", year: "numeric", ...(m[3] ? { day: "numeric" } : {}),
  });
}
export function duration(sec: number) {
  if (sec < 60) return `${Math.round(sec)}s`;
  const m = Math.floor(sec / 60);
  return m < 60 ? `${m}m ${Math.round(sec % 60)}s` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

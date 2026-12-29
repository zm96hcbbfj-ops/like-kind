import { fail, isAdmin } from "@/lib/auth";
import { rankedLeads } from "@/lib/leads";
import { listing } from "@/lib/listing";
import { csvCell, SECTIONS } from "@/lib/sections";

export async function GET(req: Request) {
  if (!(await isAdmin())) return fail("Unauthorized", 401);
  const all = new URL(req.url).searchParams.get("scope") === "all";
  const leads = await rankedLeads(all ? null : listing.id);
  const count = (l: (typeof leads)[number], k: string) => l.requests.filter((r) => r.kind === k).length;
  const header = ["Rank", "Score", "Name", "Email", "Phone", "Signed up", "Last seen", "Visits", "Total seconds",
    "Tour requests", "NDA requests", "LOI requests", "Request details", ...SECTIONS.map((s) => `${s[1]} (sec)`)];
  const rows = leads.map((l, i) => [i + 1, l.score, l.name, l.email, l.phone, l.createdAt, l.lastSeen, l.visits, l.seconds,
    count(l, "tour"), count(l, "nda"), count(l, "loi"),
    l.requests.map((r) => `${r.kind.toUpperCase()} ${r.createdAt.slice(0, 10)} ${Object.entries(r.details).map(([k, v]) => `${k}=${v}`).join(" ")}`.trim()).join(" | "),
    ...SECTIONS.map((s) => l.sections.find((x) => x.section === s[0])?.seconds ?? 0)]);
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const name = (all ? "all" : listing.id).replace(/[^\w-]/g, "");
  return new Response(csv, { headers: {
    "content-type": "text/csv; charset=utf-8", "cache-control": "private, no-store",
    "content-disposition": `attachment; filename="leads-${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
  } });
}

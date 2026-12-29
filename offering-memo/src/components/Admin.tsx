"use client";
import Link from "next/link";
import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import type { LeadRow } from "@/lib/leads";
import { duration, tel } from "@/lib/format";
import { REQUEST_TYPES, sectionLabel, type RequestType } from "@/lib/sections";
import { send } from "./api";
import { Stat } from "./ui";

export function AdminLogin({ configured, company }: { configured: boolean; company: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    try { await send("/api/admin/session", Object.fromEntries(new FormData(e.currentTarget))); window.location.reload(); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <main className="gate single">
      <form className="gate-card" onSubmit={submit}>
        <p className="eyebrow">{company}</p>
        <h2>Broker admin</h2>
        {configured ? <>
          <label>Password<input type="password" name="password" autoComplete="current-password" required autoFocus /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary wide" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
        </> : <p>Admin access is locked until the <code>ADMIN_PASSWORD</code> secret is set for this site.</p>}
      </form>
    </main>
  );
}

const when = (s: string) => new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" });
const kind = (k: string) => REQUEST_TYPES[k as RequestType] ?? k;
const FIELDS: Record<string, string> = { date: "Date", time: "Time", company: "Company", notes: "Notes", offerPrice: "Offer", financing: "Financing", closeDays: "Days to close" };

export default function Admin({ leads, all, name }: { leads: LeadRow[]; all: boolean; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const reqs = leads.flatMap((l) => l.requests.map((r) => ({ ...r, email: l.email }))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const totals = new Map<string, number>();
  leads.forEach((l) => l.sections.forEach((s) => totals.set(s.section, (totals.get(s.section) ?? 0) + s.seconds)));
  const top = [...totals].map(([section, seconds]) => ({ section, seconds })).sort((a, b) => b.seconds - a.seconds);
  const shown = leads.map((l, i) => ({ ...l, rank: i + 1 })).filter((l) => `${l.name} ${l.email} ${l.phone}`.toLowerCase().includes(q.toLowerCase()));
  const bars = (xs: { section: string; seconds: number }[]) => xs.length ? (
    <ul className="hbars">{xs.map((s) => <li key={s.section}><span>{sectionLabel(s.section)}</span><i style={{ width: `${(s.seconds / xs[0].seconds) * 100}%` }} /><b>{duration(s.seconds)}</b></li>)}</ul>
  ) : <p className="muted">No time recorded yet.</p>;
  async function remove(l: LeadRow) {
    if (!confirm(`Permanently delete ${l.name} and all of their activity?`)) return;
    try { await send("/api/admin/leads", { id: l.id }, "DELETE"); router.refresh(); } catch (e) { alert((e as Error).message); }
  }
  return (
    <div className="om admin">
      <header className="top"><div className="bar"><strong className="brand">Buyer engagement</strong>
        <div className="row"><Link className="btn small" href="/" prefetch={false}>View site</Link>
          <button className="btn small" onClick={async () => { await send("/api/admin/session", undefined, "DELETE"); window.location.reload(); }}>Sign out</button></div></div></header>
      <main className="inner">
        <div className="toolbar between">
          <h1>{all ? "All listings" : name}</h1>
          <div className="row">
            <a className="btn" href={all ? "/admin" : "/admin?scope=all"}>{all ? "This listing only" : "All listings"}</a>
            <button className="btn" onClick={() => router.refresh()}>Refresh</button>
            <a className="btn primary" href={`/api/admin/export${all ? "?scope=all" : ""}`} download>Export CSV</a>
          </div>
        </div>
        <div className="stats">
          <Stat label="Leads" value={String(leads.length)} />
          <Stat label="Visits" value={String(leads.reduce((a, l) => a + l.visits, 0))} />
          <Stat label="Time on site" value={duration(leads.reduce((a, l) => a + l.seconds, 0))} />
          <Stat label="Requests" value={String(reqs.length)} />
        </div>
        <h2>Buyers ranked by engagement</h2>
        <p className="fine">Score = 10 per visit + 5 per minute (up to 60) + 2 per section viewed + 25 per request. Times are Pacific.</p>
        {leads.length === 0 ? <p className="card muted">No leads yet. Visitors appear here after they sign in.</p> : <>
          <input className="search" type="search" placeholder="Search buyers" aria-label="Search buyers" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="tablewrap"><table className="stack">
            <thead><tr><th>#</th><th>Buyer</th><th>Contact</th><th className="r">Score</th><th className="r">Visits</th><th className="r">Time</th><th>Top section</th><th>Requests</th><th>Last seen</th></tr></thead>
            <tbody>{shown.map((l) => <Fragment key={l.id}>
              <tr>
                <td data-l="Rank">{l.rank}</td>
                <td data-l="Buyer"><button className="link" aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)}>{open === l.id ? "▾" : "▸"} {l.name}</button></td>
                <td data-l="Contact"><span><a href={`mailto:${l.email}`}>{l.email}</a><br /><a href={tel(l.phone)}>{l.phone}</a></span></td>
                <td data-l="Score" className="r"><strong>{l.score}</strong></td>
                <td data-l="Visits" className="r">{l.visits}</td>
                <td data-l="Time" className="r">{duration(l.seconds)}</td>
                <td data-l="Top section">{l.sections[0] ? sectionLabel(l.sections[0].section) : "—"}</td>
                <td data-l="Requests"><span>{l.requests.length ? l.requests.map((r) => <span key={r.id} className="tag">{kind(r.kind)}</span>) : "—"}</span></td>
                <td data-l="Last seen">{when(l.lastSeen)}</td>
              </tr>
              {open === l.id && <tr className="detail"><td colSpan={9}><div className="two">
                <div><h4>Time per section</h4>{bars(l.sections)}</div>
                <div><h4>Visits</h4><ul className="list">{l.visitLog.map((v, i) => <li key={i}>{when(v.startedAt)} · {duration(v.seconds)}{all && ` · ${v.listingId}`}</li>)}</ul>
                  <button className="btn small danger" onClick={() => remove(l)}>Delete lead</button></div>
              </div></td></tr>}
            </Fragment>)}</tbody>
          </table></div>
          <div className="two top gap">
            <div><h2>Requests</h2>
              {reqs.length === 0 && <p className="muted">No requests yet.</p>}
              {reqs.map((r) => <div key={r.id} className="card req"><span className="tag">{kind(r.kind)}</span> <strong>{r.name}</strong> <span className="muted">{when(r.createdAt)}</span>
                <div><a href={`mailto:${r.email}`}>{r.email}</a> · <a href={tel(r.phone)}>{r.phone}</a></div>
                {Object.entries(r.details).map(([k, v]) => <div key={k}><span className="muted">{FIELDS[k] ?? k}:</span> {v}</div>)}</div>)}
            </div>
            <div><h2>Most viewed sections</h2><div className="card">{bars(top)}</div></div>
          </div>
        </>}
      </main>
    </div>
  );
}

"use client";
import { useState } from "react";
import type { BuildingSystem, Listing } from "@/lib/types";
import { tel, usd } from "@/lib/format";
import { Section } from "./ui";

const ICONS: Record<string, string> = {
  roof: "M3 12 12 4l9 8M6 10v10h12V10",
  plumbing: "M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z",
  electrical: "M13 2 5 14h6l-1 8 8-12h-6z",
  hvac: "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7",
};

function SystemCard({ s, year, address }: { s: BuildingSystem; year: number; address: string }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState("");
  const age = Math.max(0, year - s.installedYear);
  const left = s.expectedLifeYears - age;
  const c = pick === "" ? null : s.contractors[+pick];
  return (
    <article className={`card sys${open ? " open" : ""}`}>
      <button type="button" className="sys-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden><path d={ICONS[s.id] ?? ICONS.roof} /></svg>
        <span className="sys-title"><strong>{s.name}</strong><span className="muted">{s.description}</span></span>
        <span className="sys-age"><strong>{age} yrs</strong><span className="muted">Installed {s.installedYear}</span></span>
        <span className="meter" aria-hidden><i style={{ width: `${Math.min(100, (age / s.expectedLifeYears) * 100)}%` }} /></span>
        <span className="sys-hint">Hover or tap to see condition</span>
        <span className="sys-reveal">
          <span><span className={`tag c-${s.condition.toLowerCase()}`}>{s.condition}</span>{" "}
            <span className="muted">{left > 0 ? `About ${left} years of typical life left` : "At or past typical service life"}</span></span>
          <span>{s.notes}</span>
          <span><strong>{s.repair}:</strong> about {usd(s.estimatedCost)}</span>
        </span>
      </button>
      {s.contractors.length > 0 && (
        <div className="sys-foot">
          <label>Get a quote from a local contractor
            <select value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Choose a contractor…</option>
              {s.contractors.map((k, i) => <option key={i} value={i}>{k.name}{k.placeholder ? " (placeholder)" : ""}</option>)}
            </select>
          </label>
          {c && (
            <div className="contractor">
              <strong>{c.name}</strong> {c.placeholder && <span className="tag warn">Placeholder</span>}
              <div className="muted">{c.license}{c.note && ` · ${c.note}`}</div>
              {c.placeholder ? (
                <div className="muted">{c.phone} · {c.email}<br />Sample contact only. Real contractors will be added here.</div>
              ) : (
                <div className="row">
                  {c.phone && <a className="btn" href={tel(c.phone)}>Call {c.phone}</a>}
                  {c.email && <a className="btn primary" href={`mailto:${c.email}?subject=${encodeURIComponent(`Quote request: ${s.repair} at ${address}`)}`}>Request quote</a>}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export default function Systems({ l }: { l: Listing }) {
  const year = +l.asOf.slice(0, 4);
  return (
    <Section id="systems" kicker="Capital needs" title="Building systems" alt>
      <p className="lede">See the age of each major system. Hover over or tap one to reveal its condition.</p>
      <div className="grid2 top">{l.systems.map((s) => <SystemCard key={s.id} s={s} year={year} address={`${l.property.address}, ${l.property.city}`} />)}</div>
    </Section>
  );
}

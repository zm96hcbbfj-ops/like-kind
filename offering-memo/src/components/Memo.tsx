"use client";
import { useEffect, useRef, useState } from "react";
import type { Listing } from "@/lib/types";
import { statement } from "@/lib/finance";
import { num, pct, photo, tel, usd } from "@/lib/format";
import { SECTIONS, type RequestType } from "@/lib/sections";
import { send } from "./api";
import { useTracking } from "./useTracking";
import { Img, Modal, Section, Stat } from "./ui";
import { Adu, Calculator, Financials, RentRoll } from "./Financials";
import { Comps, Council, Developments, Neighborhood } from "./Maps";
import Systems from "./Systems";

const SHORT: Record<string, string> = { details: "Details", adu: "ADUs", systems: "Systems", comps: "Comps", developments: "Pipeline", council: "Council" };
type Visitor = { name: string; email: string; phone: string };
const TITLES: Record<RequestType, string> = { tour: "Book a tour", nda: "Request an NDA", loi: "Request an LOI" };

function RequestForm({ kind, v, l, onClose }: { kind: RequestType; v: Visitor; l: Listing; onClose: () => void }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setState("busy"); setError("");
    try { await send("/api/requests", { ...Object.fromEntries(new FormData(e.currentTarget)), kind }); setState("done"); }
    catch (err) { setError((err as Error).message); setState("idle"); }
  }
  const today = new Date().toLocaleDateString("en-CA");
  return (
    <Modal title={TITLES[kind]} onClose={onClose}>
      {state === "done" ? (
        <div role="status"><p><strong>Request received.</strong> {l.broker.name} will follow up with you at {v.email} or {v.phone}.</p><button className="btn primary" onClick={onClose}>Done</button></div>
      ) : (
        <form onSubmit={submit} className="form">
          <p className="who"><strong>{v.name}</strong><br />{v.email} · {v.phone}</p>
          {kind === "tour" && <div className="grid2">
            <label>Preferred date<input type="date" name="date" min={today} required /></label>
            <label>Preferred time<select name="time"><option>Morning</option><option>Midday</option><option>Afternoon</option></select></label>
          </div>}
          {kind === "loi" && <>
            <div className="grid2">
              <label>Offer price (optional)<input name="offerPrice" placeholder={usd(l.property.price)} maxLength={30} /></label>
              <label>Days to close (optional)<input name="closeDays" type="number" min={1} max={365} /></label>
            </div>
            <label>Financing<select name="financing"><option>Conventional loan</option><option>All cash</option><option>1031 exchange</option><option>Agency loan</option><option>Other</option></select></label>
          </>}
          <label>{kind === "nda" ? "Company or buying entity" : "Company"} (optional)<input name="company" maxLength={200} autoComplete="organization" /></label>
          <label>Notes (optional)<textarea name="notes" rows={3} maxLength={1500} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary wide" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send request"}</button>
        </form>
      )}
    </Modal>
  );
}

function Gallery({ photos }: { photos: Listing["photos"] }) {
  const [i, setI] = useState<number | null>(null);
  const go = (d: number) => setI((x) => (x == null ? x : (x + d + photos.length) % photos.length));
  useEffect(() => {
    if (i == null) return;
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") setI((x) => ((x ?? 0) + 1) % photos.length); if (e.key === "ArrowLeft") setI((x) => ((x ?? 0) - 1 + photos.length) % photos.length); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [i, photos.length]);
  return <>
    <div className="gallery">{photos.map((p, n) => <button key={n} onClick={() => setI(n)} aria-label={`Open photo: ${p.caption}`}><Img src={photo(p.file)} alt={p.caption} /><span>{p.caption}</span></button>)}</div>
    {i != null && <Modal wide title={photos[i].caption} onClose={() => setI(null)}>
      <Img className="lightbox" src={photo(photos[i].file)} alt={photos[i].caption} />
      <div className="row between"><button className="btn" onClick={() => go(-1)}>← Previous</button><span className="muted">{i + 1} / {photos.length}</span><button className="btn" onClick={() => go(1)}>Next →</button></div>
    </Modal>}
  </>;
}

export default function Memo({ listing: l, visitor: v }: { listing: Listing; visitor: Visitor }) {
  const active = useTracking();
  const [req, setReq] = useState<RequestType | null>(null);
  const [mobile, setMobile] = useState(false);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = nav.current, a = n?.querySelector<HTMLElement>("[aria-current]");
    if (n && a) n.scrollTo({ left: a.offsetLeft - n.clientWidth / 2 + a.clientWidth / 2 });
  }, [active]);

  const p = l.property, b = l.broker, n = l.rentRoll.length;
  const sf = l.rentRoll.reduce((a, u) => a + u.sqft, 0);
  const occ = l.rentRoll.filter((u) => u.currentRent != null).length / n;
  const cur = statement(l, "current"), mkt = statement(l, "market");
  const trend = l.market.rentTrend, hi = Math.max(...trend.map((t) => t.rent)), lo = Math.min(...trend.map((t) => t.rent)) * 0.85;
  const sections = SECTIONS.filter(([id]) => id !== "adu" || l.adu.options.length > 0);
  const actions = <div className="actions">
    <button className="btn primary" onClick={() => setReq("tour")}>Book a tour</button>
    <button className="btn" onClick={() => setReq("nda")}>Request NDA</button>
    <button className="btn" onClick={() => setReq("loi")}>Request LOI</button>
  </div>;

  return (
    <div className={mobile ? "frame-outer" : ""}>
      {mobile && <button className="btn exit-mobile" onClick={() => setMobile(false)}>Exit mobile view</button>}
      <div className={`om${mobile ? " frame" : ""}`}>
        {l.isExample && <div className="example" role="note"><strong>EXAMPLE</strong> {l.exampleNotice}</div>}
        <header className="top">
          <div className="bar">
            <a href="#overview" className="brand">{b.company}</a>
            <div className="row">
              <button className="btn small desk-only" onClick={() => setMobile(!mobile)}>{mobile ? "Desktop view" : "Mobile view"}</button>
              <button className="btn small primary desk-only" onClick={() => setReq("tour")}>Book a tour</button>
              <span className="avatar" title={`${v.name} (${v.email})`}>{v.name[0]?.toUpperCase()}</span>
            </div>
          </div>
          <nav ref={nav} aria-label="Sections">{sections.map(([id, t]) => <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined}>{SHORT[id] ?? t}</a>)}</nav>
        </header>
        <main>
          <section id="overview" data-section="overview">
            <div className="hero">
              {l.photos[0] && <Img src={photo(l.photos[0].file)} alt="" loading="eager" />}
              <div className="inner">
                <p className="eyebrow">Offering memorandum · {p.neighborhood}, {p.city}</p>
                <h1>{p.name}</h1>
                <p className="tagline">{p.tagline}</p>
                <p>{p.address}, {p.city}, {p.state} {p.zip}</p>
                {actions}
              </div>
            </div>
            <div className="inner overview">
              <div className="stats five">
                <Stat label="Offering price" value={usd(p.price)} />
                <Stat label="Cap rate" value={pct(cur.noi / p.price)} note={`${pct(mkt.noi / p.price)} at market`} />
                <Stat label="Units" value={String(n)} note={`${pct(occ, 0)} occupied`} />
                <Stat label="Price / unit" value={usd(p.price / n)} />
                <Stat label="Price / SF" value={usd(p.price / sf)} note={`${num(sf)} SF`} />
              </div>
              <p className="lede">{p.description}</p>
              <Gallery photos={l.photos} />
            </div>
          </section>
          <Section id="highlights" kicker="The opportunity" title="Investment highlights" alt>
            <div className="grid3">{l.highlights.map((h, i) => <div key={h.title} className="card"><span className="idx">{String(i + 1).padStart(2, "0")}</span><h3>{h.title}</h3><p className="muted">{h.text}</p></div>)}</div>
          </Section>
          <Section id="details" kicker="The asset" title="Property details">
            <div className="two">
              <dl className="kv boxed">{[{ label: "Units", value: String(n) }, { label: "Rentable area", value: `${num(sf)} SF` }, { label: "County", value: p.county }, ...p.details].map((d) => <div key={d.label}><dt>{d.label}</dt><dd>{d.value}</dd></div>)}</dl>
              <div className="card"><h3>Amenities</h3><ul className="list checks">{p.amenities.map((a) => <li key={a}>{a}</li>)}</ul></div>
            </div>
          </Section>
          <RentRoll l={l} />
          <Financials l={l} />
          <Calculator l={l} />
          {l.adu.options.length > 0 && <Adu l={l} />}
          <Systems l={l} />
          <Neighborhood l={l} />
          <Comps l={l} />
          <Section id="market" kicker={p.county} title="Market overview">
            <p className="lede">{l.market.summary}</p>
            <div className="stats">{l.market.stats.map((s) => <Stat key={s.label} {...s} />)}</div>
            <div className="two">
              {trend.length > 0 && <div className="card"><h3>Average asking rent</h3>
                <div className="bars">{trend.map((t) => <div key={t.year}><b>{usd(t.rent)}</b><i style={{ height: `${((t.rent - lo) / (hi - lo || 1)) * 75}%` }} /><span>{t.year}</span></div>)}</div>
                <p className="fine">Source: {l.market.source}</p></div>}
              <div className="card"><h3>Major employers nearby</h3><ul className="list">{l.market.employers.map((e) => <li key={e}>{e}</li>)}</ul></div>
            </div>
          </Section>
          <Developments l={l} />
          <Council l={l} />
          <Section id="contact" kicker="Next steps" title="Contact the listing broker" alt>
            <div className="two">
              <div className="card broker">
                <div className="avatar big">{b.name.split(" ").map((w) => w[0]).join("")}</div>
                <div><h3>{b.name}</h3><p className="muted">{b.title}, {b.company}</p>
                  <p><a href={tel(b.phone)}>{b.phone}</a><br /><a href={`mailto:${b.email}?subject=${encodeURIComponent(p.name)}`}>{b.email}</a></p>
                  <p className="fine">{b.office} · {b.license}</p></div>
              </div>
              <div><p>{l.offerProcess}</p>{actions}</div>
            </div>
            <div className="disclaimer"><h3>Disclaimers</h3>{l.isExample && <p><strong>{l.exampleNotice}</strong></p>}{l.disclaimers.map((d) => <p key={d}>{d}</p>)}</div>
            <p className="fine">Signed in as {v.name} ({v.email}). <button className="link" onClick={async () => { await send("/api/session", undefined, "DELETE"); window.scrollTo(0, 0); window.location.reload(); }}>Sign out</button></p>
          </Section>
        </main>
        <div className="dock">
          <button className="btn primary" onClick={() => setReq("tour")}>Book tour</button>
          <button className="btn" onClick={() => setReq("nda")}>NDA</button>
          <button className="btn" onClick={() => setReq("loi")}>LOI</button>
          <a className="btn" href={tel(b.phone)}>Call</a>
        </div>
      </div>
      {req && <RequestForm kind={req} v={v} l={l} onClose={() => setReq(null)} />}
    </div>
  );
}

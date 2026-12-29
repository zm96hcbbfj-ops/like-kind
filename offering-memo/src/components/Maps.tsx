"use client";
import { useMemo, useState } from "react";
import type { Development, Listing, Place } from "@/lib/types";
import { distanceMeters, statement } from "@/lib/finance";
import { date, miles, num, pct, photo, safeUrl, short, usd, usd2 } from "@/lib/format";
import MapView, { type Pin } from "./MapView";
import { Chips, Img, Section, Stat } from "./ui";

const CATS = { restaurant: ["Restaurants", "R"], transit: ["Transit", "T"], attraction: ["Attractions", "A"] } as const;

export function Neighborhood({ l }: { l: Listing }) {
  const [cat, setCat] = useState<"all" | Place["category"]>("all");
  const [sel, setSel] = useState<string | null>(null);
  const home = l.property;
  const routes = useMemo(() => Object.fromEntries(l.places.map((p) => {
    if (p.route) return [p.id, { ...p.route, est: false }];
    const d = distanceMeters(home, p) * 1.25; // rough street-grid allowance
    return [p.id, { distanceMeters: d, durationSeconds: d / 1.34, path: [[home.lng, home.lat], [p.lng, p.lat]], est: true }];
  })), [l.places, home]);
  const shown = l.places.filter((p) => cat === "all" || p.category === cat).sort((a, b) => routes[a.id].durationSeconds - routes[b.id].durationSeconds);
  const pins: Pin[] = shown.map((p) => ({ ...p, label: CATS[p.category]?.[1] ?? "•", title: p.name, tone: p.category }));
  const p = l.places.find((x) => x.id === sel);
  const mins = (id: string) => Math.max(1, Math.round(routes[id].durationSeconds / 60));
  return (
    <Section id="neighborhood" kicker="Location" title={`Walk around ${home.neighborhood}`}>
      <div className="toolbar"><Chips label="Place type" value={cat} onChange={(c) => { setCat(c); setSel(null); }}
        options={[["all", "All"], ["restaurant", "Restaurants"], ["transit", "Transit"], ["attraction", "Attractions"]]} /></div>
      <div className="mapsplit">
        <div>
          <MapView label="Neighborhood map" center={home} pins={pins} selected={sel} onSelect={setSel} route={sel ? routes[sel].path : null} />
          <div className="routebar" aria-live="polite">
            {p ? <><strong>{p.name}</strong><span>🚶 {mins(p.id)} min walk</span><span>{miles(routes[p.id].distanceMeters)}{routes[p.id].est && " (estimate)"}</span>
              <a href={`https://www.google.com/maps/dir/?api=1&origin=${home.lat},${home.lng}&destination=${p.lat},${p.lng}&travelmode=walking`} target="_blank" rel="noreferrer">Directions ↗</a></>
              : <span className="muted">Tap a place to see the walking route.</span>}
          </div>
        </div>
        <ul className="picklist">
          {shown.map((x) => (
            <li key={x.id}><button aria-pressed={x.id === sel} onClick={() => setSel(x.id)}>
              <span className={`dot pin-${x.category}`}>{CATS[x.category]?.[1]}</span>
              <span className="grow"><strong>{x.name}</strong><small>{x.description}</small></span>
              <span className="r"><strong>{mins(x.id)} min</strong><small>{miles(routes[x.id].distanceMeters)}</small></span>
            </button></li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function Comps({ l }: { l: Listing }) {
  const [sel, setSel] = useState<string | null>(null);
  const cs = l.saleComps, home = l.property;
  const idx = cs.findIndex((c) => c.id === sel);
  const c = cs[idx];
  const avg = (f: (c: (typeof cs)[number]) => number) => cs.reduce((a, x) => a + f(x), 0) / (cs.length || 1);
  const go = (d: number) => setSel(cs[(idx + d + cs.length) % cs.length].id);
  const pins: Pin[] = cs.map((x, i) => ({ ...x, label: `${i + 1} · ${short(x.price)}`, title: x.name, tone: "comp" }));
  return (
    <Section id="comps" kicker="Comparables" title="Sale and rent comps" alt>
      {cs.length > 0 && <>
        <p className="lede">Fly around recent sales in 3D. Select a pin for details. Drag to move, right-drag or use two fingers to rotate and tilt.</p>
        <div className="comps3d">
          <MapView threeD label="3D sales comparables map" center={home} pins={pins} selected={sel} onSelect={setSel} />
          {c ? (
            <aside className="compcard" aria-live="polite">
              <button className="x" onClick={() => setSel(null)} aria-label="Close comp">×</button>
              {c.photo && <Img src={photo(c.photo)} alt={c.name} />}
              <div className="pad">
                <h3>{idx + 1}. {c.name}</h3>
                <p className="muted">{c.address} · {c.units} units · Built {c.yearBuilt} · Sold {date(c.saleDate)}</p>
                <dl className="kv">
                  <div><dt>Price</dt><dd>{usd(c.price)}</dd></div>
                  <div><dt>Price / unit</dt><dd>{usd(c.price / c.units)}</dd></div>
                  <div><dt>Cap rate</dt><dd>{c.capRate.toFixed(2)}%</dd></div>
                  <div><dt>Buyer</dt><dd>{c.buyer}</dd></div>
                </dl>
                <div className="row between"><button className="btn" onClick={() => go(-1)}>← Previous</button><button className="btn" onClick={() => go(1)}>Next →</button></div>
              </div>
            </aside>
          ) : <aside className="compcard pad"><h3>{cs.length} recent sales</h3><p className="muted">Select a pin on the map, or tour the comps one by one.</p><button className="btn primary wide flybtn" onClick={() => setSel(cs[0].id)}>Start fly-through</button><ul className="picklist">{cs.map((x, i) => <li key={x.id}><button onClick={() => setSel(x.id)}><span className="dot pin-comp">{i + 1}</span><span className="grow"><strong>{x.name}</strong><small>{usd(x.price)} · {x.capRate.toFixed(2)}% cap</small></span></button></li>)}</ul></aside>}
        </div>
        <h3 className="sub">Sale comparables</h3>
        <div className="tablewrap"><table className="stack">
          <thead><tr><th>Property</th><th>Sold</th><th className="r">Units</th><th className="r">Price</th><th className="r">$/Unit</th><th className="r">Cap rate</th><th>Buyer</th></tr></thead>
          <tbody>
            <tr className="hl"><td data-l="Property"><strong>★ {home.name} (asking)</strong></td><td data-l="Sold">—</td><td data-l="Units" className="r">{l.rentRoll.length}</td><td data-l="Price" className="r">{usd(home.price)}</td><td data-l="$/Unit" className="r">{usd(home.price / l.rentRoll.length)}</td><td data-l="Cap rate" className="r">{pct(statement(l, "current").noi / home.price)}</td><td data-l="Buyer">—</td></tr>
            {cs.map((x, i) => <tr key={x.id} className={x.id === sel ? "sel" : ""}>
              <td data-l="Property"><button className="link" onClick={() => { setSel(x.id); document.querySelector(".comps3d")?.scrollIntoView({ block: "center" }); }}>{i + 1}. {x.name}</button></td>
              <td data-l="Sold">{date(x.saleDate)}</td><td data-l="Units" className="r">{x.units}</td><td data-l="Price" className="r">{usd(x.price)}</td><td data-l="$/Unit" className="r">{usd(x.price / x.units)}</td><td data-l="Cap rate" className="r">{x.capRate.toFixed(2)}%</td><td data-l="Buyer">{x.buyer}</td></tr>)}
          </tbody>
          <tfoot><tr><td>Comp average</td><td className="hide-m" colSpan={2} /><td data-l="Avg price" className="r">{usd(avg((x) => x.price))}</td><td data-l="Avg $/Unit" className="r">{usd(avg((x) => x.price / x.units))}</td><td data-l="Avg cap" className="r">{avg((x) => x.capRate).toFixed(2)}%</td><td className="hide-m" /></tr></tfoot>
        </table></div>
      </>}
      {l.rentComps.length > 0 && <>
        <h3 className="sub">Rent comparables</h3>
        <div className="tablewrap"><table className="stack">
          <thead><tr><th>Property</th><th>Unit type</th><th className="r">SF</th><th className="r">Rent / mo</th><th className="r">$/SF</th><th className="r">Built</th><th className="r">Distance</th></tr></thead>
          <tbody>{l.rentComps.map((x, i) => <tr key={i}><td data-l="Property"><span><strong>{x.name}</strong> <span className="muted">{x.address}</span></span></td><td data-l="Type">{x.type}</td><td data-l="SF" className="r">{num(x.sqft)}</td><td data-l="Rent" className="r">{usd(x.rent)}</td><td data-l="$/SF" className="r">{usd2(x.rent / x.sqft)}</td><td data-l="Built" className="r">{x.yearBuilt}</td><td data-l="Distance" className="r">{x.distanceMiles} mi</td></tr>)}</tbody>
        </table></div>
      </>}
    </Section>
  );
}

const units = (d: Development) => d.unitMix.reduce((a, m) => a + m.count, 0);

export function Developments({ l }: { l: Listing }) {
  const ds = l.developments;
  const [sel, setSel] = useState<string | null>(null);
  const d = ds.find((x) => x.id === sel);
  const pins: Pin[] = ds.map((x) => ({ ...x, label: String(units(x)), title: x.name, tone: "dev" }));
  return (
    <Section id="developments" kicker="Supply pipeline" title="New construction nearby" alt>
      {ds.length === 0 ? <p className="muted">No nearby projects are listed.</p> : <>
        <div className="stats">
          <Stat label="Projects" value={String(ds.length)} />
          <Stat label="Units in pipeline" value={num(ds.reduce((a, x) => a + units(x), 0))} />
          <Stat label="Next expected delivery" value={date([...ds].map((x) => x.certificateOfOccupancy).sort()[0])} />
        </div>
        <div className="mapsplit">
          <MapView label="New development map" center={l.property} pins={pins} selected={sel} onSelect={setSel} />
          <div>
            {d && <div className="card devcard" aria-live="polite">
              <span className="tag">{d.status}</span>
              <h3>{d.name}</h3>
              <dl className="kv">
                <div><dt>Developer</dt><dd>{d.developer}</dd></div>
                <div><dt>Est. certificate of occupancy</dt><dd>{date(d.certificateOfOccupancy)}</dd></div>
                <div><dt>Address</dt><dd>{d.address}</dd></div>
                <div><dt>Distance</dt><dd>{miles(distanceMeters(l.property, d))}</dd></div>
              </dl>
              <h4>Unit mix · {units(d)} units</h4>
              <div className="mix">{d.unitMix.map((m, i) => <i key={m.type} className={`m${i % 4}`} style={{ flex: m.count }} />)}</div>
              <ul className="legend">{d.unitMix.map((m, i) => <li key={m.type}><i className={`m${i % 4}`} />{m.type}: <strong>{m.count}</strong> ({pct(m.count / units(d), 0)})</li>)}</ul>
            </div>}
            <ul className="picklist">{ds.map((x) => <li key={x.id}><button aria-pressed={x.id === sel} onClick={() => setSel(x.id)}>
              <span className="dot pin-dev">{units(x)}</span>
              <span className="grow"><strong>{x.name}</strong><small>{x.developer} · {x.status}</small></span>
              <small>{date(x.certificateOfOccupancy)}</small></button></li>)}</ul>
          </div>
        </div>
      </>}
    </Section>
  );
}

export function Council({ l }: { l: Listing }) {
  const c = l.council;
  const [cat, setCat] = useState("All");
  const cats = ["All", ...new Set(c.items.map((i) => i.category))];
  const items = c.items.filter((i) => cat === "All" || i.category === cat).sort((a, b) => a.voteDate.localeCompare(b.voteDate));
  return (
    <Section id="council" kicker="Local policy" title={`${c.body} agenda`}>
      {c.items.length === 0 ? <p className="lede">No upcoming votes on new development, rent caps or related ordinances are listed.</p> : <>
        <div className="toolbar"><Chips label="Filter agenda" options={cats.map((x) => [x, x] as const)} value={cat} onChange={setCat} /></div>
        <div className="agenda">{items.map((i) => (
          <article key={i.title} className="card item">
            <div className="when"><small>Expected vote</small><strong>{date(i.voteDate)}</strong></div>
            <div><span className="tag">{i.category}</span> <span className="muted">{i.status}</span>
              <h3>{i.title}</h3><p>{i.summary}</p>{i.impact && <p className="impact"><strong>Possible impact:</strong> {i.impact}</p>}</div>
          </article>))}</div>
      </>}
      <p className="fine">Updated {date(c.updated)}. Dates can change. {safeUrl(c.agendaUrl) && <a href={safeUrl(c.agendaUrl)} target="_blank" rel="noreferrer">View the official agenda ↗</a>}</p>
    </Section>
  );
}

"use client";
import { useState } from "react";
import type { Listing } from "@/lib/types";
import { proForma, statement, underwrite, unitRent, type Basis, type Inputs } from "@/lib/finance";
import { date, num, pct, usd, usd2 } from "@/lib/format";
import { Chips, Section, Stat } from "./ui";

const BASES = [["current", "Current rents"], ["market", "Market rents"]] as const;

export function RentRoll({ l }: { l: Listing }) {
  const [over, setOver] = useState<Record<string, Basis>>({});
  const basisOf = (u: string): Basis => over[u] ?? "current";
  const setAll = (b: Basis) => setOver(Object.fromEntries(l.rentRoll.map((u) => [u.unit, b])));
  const total = l.rentRoll.reduce((a, u) => a + unitRent(u, basisOf(u.unit)), 0);
  const cur = statement(l, "current").gpr / 12;
  const mkt = statement(l, "market").gpr / 12;
  const onMarket = l.rentRoll.filter((u) => basisOf(u.unit) === "market").length;
  const mode = onMarket === 0 ? "current" : onMarket === l.rentRoll.length ? "market" : "mixed";
  return (
    <Section id="rent-roll" kicker="Income" title="Rent roll" alt>
      <div className="toolbar">
        <Chips label="Set all units" options={BASES} value={mode as Basis} onChange={setAll} />
        <span className="muted">Or switch units one at a time.</span>
      </div>
      <div className="stats">
        <Stat label="Monthly rent" value={usd(total)} note={`${onMarket} of ${l.rentRoll.length} units at market`} />
        <Stat label="Annual rent" value={usd(total * 12)} />
        <Stat label="Gain over current" value={usd((total - cur) * 12)} note="per year" />
        <Stat label="Total upside available" value={pct(mkt / cur - 1, 1)} note={`${usd((mkt - cur) * 12)} per year`} />
      </div>
      <div className="tablewrap">
        <table className="stack">
          <thead><tr><th>Unit</th><th>Type</th><th>SF</th><th>Condition</th><th>Lease end</th><th>Rent basis</th><th className="r">Rent / mo</th><th className="r">$/SF</th><th className="r">Upside left</th></tr></thead>
          <tbody>
            {l.rentRoll.map((u) => {
              const b = basisOf(u.unit), rent = unitRent(u, b), up = u.marketRent - rent;
              return (
                <tr key={u.unit} className={b === "market" ? "hl" : ""}>
                  <td data-l="Unit"><strong>{u.unit}</strong></td>
                  <td data-l="Type">{u.type}</td>
                  <td data-l="SF">{num(u.sqft)}</td>
                  <td data-l="Condition">{u.condition}</td>
                  <td data-l="Lease end">{u.currentRent == null ? <span className="tag warn">Vacant</span> : date(u.leaseEnd)}</td>
                  <td data-l="Basis">
                    <button type="button" role="switch" aria-checked={b === "market"} aria-label={`Market rent for unit ${u.unit}`} className="switch"
                      onClick={() => setOver({ ...over, [u.unit]: b === "market" ? "current" : "market" })}>
                      <i />{b === "market" ? "Market" : "Current"}
                    </button>
                  </td>
                  <td data-l="Rent / mo" className="r"><strong>{usd(rent)}</strong></td>
                  <td data-l="$/SF" className="r">{usd2(rent / u.sqft)}</td>
                  <td data-l="Upside left" className="r">{up > 0 ? `+${usd(up)}` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot><tr><td colSpan={2}>Total</td><td data-l="Total SF">{num(l.rentRoll.reduce((a, u) => a + u.sqft, 0))}</td><td colSpan={3} className="hide-m" /><td data-l="Total / mo" className="r">{usd(total)}</td><td className="hide-m" /><td data-l="Upside left" className="r">{usd(mkt - total)}</td></tr></tfoot>
        </table>
      </div>
      <p className="fine">Vacant units are shown at market rent. As of {date(l.asOf)}.</p>
    </Section>
  );
}

export function Financials({ l }: { l: Listing }) {
  const c = statement(l, "current"), m = statement(l, "market"), f = l.financials, price = l.property.price;
  const pf = proForma(l);
  const row = (label: string, a: number, b: number, cls = "", fmt = usd) => (
    <tr key={label} className={cls}><td>{label}</td><td className="r">{fmt(a)}</td><td className="r">{fmt(b)}</td></tr>
  );
  return (
    <Section id="financials" kicker="Operations" title="Income, expenses and pro forma">
      <div className="two">
        <div className="card">
          <h3>Annual operating statement</h3>
          <table className="fin">
            <thead><tr><th /><th className="r">Current</th><th className="r">Market</th></tr></thead>
            <tbody>
              {row("Gross potential rent", c.gpr, m.gpr)}
              {row(`Less vacancy (${f.vacancyPct}%)`, -c.vacancy, -m.vacancy)}
              {f.otherIncome.map((i) => row(i.label, i.current, i.market))}
              {row("Effective gross income", c.egi, m.egi, "sum")}
              {f.expenses.map((i) => row(i.label, i.current, i.market))}
              {row("Total expenses", c.expenses, m.expenses, "sum")}
              {row("Net operating income", c.noi, m.noi, "total")}
              {row("Cap rate", c.noi / price, m.noi / price, "", pct)}
              {row("Gross rent multiplier", price / c.gpr, price / m.gpr, "", (n) => n.toFixed(2))}
              {row("Expense ratio", c.expenses / c.egi, m.expenses / m.egi, "", (n) => pct(n, 1))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>{f.proForma.years}-year pro forma</h3>
          <div className="tablewrap">
            <table className="fin">
              <thead><tr><th>Year</th><th className="r">Income</th><th className="r">Expenses</th><th className="r">NOI</th><th className="r">Yield</th></tr></thead>
              <tbody>{pf.map((y) => <tr key={y.year}><td>{y.year}</td><td className="r">{usd(y.egi)}</td><td className="r">{usd(y.expenses)}</td><td className="r"><strong>{usd(y.noi)}</strong></td><td className="r">{pct(y.noi / price)}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="bars" aria-hidden>
            {pf.map((y) => <div key={y.year}><i style={{ height: `${Math.max(4, (y.noi / Math.max(...pf.map((z) => z.noi))) * 100)}%` }} /><span>Yr {y.year}</span></div>)}
          </div>
          <p className="fine">Assumes {f.proForma.rentGrowthPct}% annual income growth and {f.proForma.expenseGrowthPct}% expense growth. Yield is NOI divided by the asking price. {f.notes}</p>
        </div>
      </div>
    </Section>
  );
}

function Slider({ label, value, min, max, step, onChange, prefix, suffix }: { label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void; prefix?: string; suffix?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="slider">
      <div className="slider-top">
        <span>{label}</span>
        <label className="numbox">{prefix}<input aria-label={label} type="text" inputMode="decimal"
          value={draft ?? value.toLocaleString("en-US")} onFocus={() => setDraft(String(value))} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
          onChange={(e) => { setDraft(e.target.value); const n = parseFloat(e.target.value.replace(/,/g, "")); if (n >= min && n <= max) onChange(n); }}
          onBlur={() => { const n = parseFloat((draft ?? "").replace(/,/g, "")); if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n))); setDraft(null); }} />{suffix}</label>
      </div>
      <input type="range" aria-label={`${label} slider`} min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </div>
  );
}

export function Calculator({ l }: { l: Listing }) {
  const u = l.underwriting, ask = l.property.price;
  const init: Inputs = { price: ask, downPct: u.downPaymentPct, ratePct: u.interestRatePct, growthPct: u.rentGrowthPct, basis: "current" };
  const [i, setI] = useState(init);
  const [yr, setYr] = useState("1");
  const r = underwrite(l, i);
  const row = r.rows[+yr - 1];
  const set = (k: keyof Inputs) => (n: number) => setI({ ...i, [k]: n });
  const step = Math.max(1000, Math.round(ask / 400 / 1000) * 1000);
  const tone = (n: number) => (n < 0 ? "neg" : "pos");
  return (
    <Section id="calculator" kicker="Underwriting" title="Run your own numbers" alt>
      <div className="calc">
        <div className="card">
          <Chips label="Starting rents" options={BASES} value={i.basis} onChange={(basis) => setI({ ...i, basis })} />
          <Slider label="Purchase price" prefix="$" value={i.price} min={Math.round(ask * 0.7)} max={Math.round(ask * 1.2)} step={step} onChange={set("price")} />
          <Slider label="Down payment" suffix="%" value={i.downPct} min={10} max={100} step={1} onChange={set("downPct")} />
          <Slider label="Interest rate" suffix="%" value={i.ratePct} min={2} max={12} step={0.05} onChange={set("ratePct")} />
          <Slider label="Annual rent growth" suffix="%" value={i.growthPct} min={-3} max={10} step={0.25} onChange={set("growthPct")} />
          <button className="btn" onClick={() => { setI(init); setYr("1"); }}>Reset</button>
        </div>
        <div>
          <div className="toolbar"><span className="muted">Show results for</span>
            <Chips label="Projection year" options={r.rows.map((x) => [String(x.year), `Year ${x.year}`] as const)} value={yr} onChange={setYr} /></div>
          <div className="stats three" aria-live="polite">
            <Stat label="Cap rate" value={pct(r.capRate)} note="Year 1 NOI ÷ price" />
            <Stat label={`Year ${yr} cash flow`} value={usd(row.cashFlow)} note={`${usd(row.cashFlow / 12)} / month`} tone={tone(row.cashFlow)} />
            <Stat label="Cash-on-cash" value={pct(row.coc)} note={`Year ${yr}`} tone={tone(row.coc)} />
          </div>
          <dl className="kv">
            <div><dt>Cash invested</dt><dd>{usd(r.equity)}</dd></div>
            <div><dt>Loan amount</dt><dd>{usd(r.loan)}</dd></div>
            <div><dt>Annual debt service</dt><dd>{usd(r.debt)}</dd></div>
            <div><dt>Debt coverage (DSCR)</dt><dd>{r.dscr == null ? "No debt" : `${r.dscr.toFixed(2)}x`}</dd></div>
          </dl>
          <div className="tablewrap">
            <table className="fin">
              <thead><tr><th>Year</th><th className="r">NOI</th><th className="r">Cash flow</th><th className="r">Cash-on-cash</th></tr></thead>
              <tbody>{r.rows.map((x) => <tr key={x.year} className={String(x.year) === yr ? "hl" : ""}><td>{x.year}</td><td className="r">{usd(x.noi)}</td><td className={`r ${tone(x.cashFlow)}`}>{usd(x.cashFlow)}</td><td className="r">{pct(x.coc)}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="fine">Rent growth applies from year 2. Assumes a {u.amortizationYears}-year amortization, {u.closingCostsPct}% closing costs, {l.financials.vacancyPct}% vacancy and {l.financials.proForma.expenseGrowthPct}% annual expense growth. Before income taxes.</p>
        </div>
      </div>
    </Section>
  );
}

export function Adu({ l }: { l: Listing }) {
  const a = l.adu;
  const [off, setOff] = useState<string[]>([]);
  const on = a.options.filter((o) => !off.includes(o.name));
  const cost = on.reduce((s, o) => s + o.cost, 0);
  const noi = on.reduce((s, o) => s + o.monthlyRent * 12, 0) * (1 - a.operatingExpensePct / 100);
  const cap = statement(l, "market").noi / l.property.price;
  return (
    <Section id="adu" kicker="Value-add" title="ADU potential">
      <p className="lede">{a.summary}</p>
      <div className="grid2">
        {a.options.map((o) => (
          <label key={o.name} className="card check">
            <input type="checkbox" checked={!off.includes(o.name)} onChange={(e) => setOff(e.target.checked ? off.filter((n) => n !== o.name) : [...off, o.name])} />
            <span><strong>{o.name}</strong><br /><span className="muted">{o.type} · {num(o.sqft)} SF</span><br />Est. cost {usd(o.cost)} · Est. rent {usd(o.monthlyRent)}/mo</span>
          </label>
        ))}
      </div>
      <div className="stats">
        <Stat label="Estimated cost" value={usd(cost)} />
        <Stat label="Added annual NOI" value={usd(noi)} />
        <Stat label="Yield on cost" value={cost ? pct(noi / cost, 1) : "—"} />
        <Stat label="Est. value created" value={usd(noi / cap)} note={`At ${pct(cap)} market cap rate`} />
      </div>
      <ul className="list">{a.considerations.map((c) => <li key={c}>{c}</li>)}</ul>
      <p className="fine">NOI assumes {a.operatingExpensePct}% of rent goes to vacancy and operating costs.</p>
    </Section>
  );
}

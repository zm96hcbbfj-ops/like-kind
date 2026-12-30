"use client";

import { useEffect, useMemo, useState } from "react";
import { dealToCandidate, propertyToCandidate } from "@/lib/candidates";
import {
  annualDebtService,
  cashOnCash,
  capRate,
  dstPath,
  exchangeClock,
  growFlat,
  notePath,
  projectProperty,
  saleTaxDrag,
  type LoanTerms,
} from "@/lib/finance";
import { money, pct } from "@/lib/format";
import type { Candidate, Deal, Property, WatchlistClient } from "@/lib/types";
import { clientEquity } from "@/lib/watch-match";

type Props = {
  initialClientId?: string;
  initialCandidateKey?: string;
};

const PATH_COLORS: Record<string, string> = {
  "Stay put": "#1f6f6a",
  Replacement: "#c45c26",
  "S&P 500": "#2a3a48",
  "Treasuries / HYSA": "#5d6d7c",
  DST: "#9a6b16",
  "Seller-carry note": "#8f2f2f",
};

export function AnalyzeClient({ initialClientId, initialCandidateKey }: Props) {
  const [clients, setClients] = useState<WatchlistClient[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [clientId, setClientId] = useState(initialClientId ?? "");
  const [selected, setSelected] = useState<string[]>(
    initialCandidateKey ? [initialCandidateKey] : [],
  );
  const [rate, setRate] = useState("6.5");
  const [amort, setAmort] = useState("30");
  const [interestOnly, setInterestOnly] = useState(false);
  const [ltv, setLtv] = useState("65");
  const [reinvestAll, setReinvestAll] = useState(true);
  const [years, setYears] = useState("10");
  const [rentGrowth, setRentGrowth] = useState("3");
  const [expenseGrowth, setExpenseGrowth] = useState("2.5");
  const [appreciation, setAppreciation] = useState("3");
  const [spReturn, setSpReturn] = useState("8.5");
  const [cashRate, setCashRate] = useState("4.2");
  const [dstYield, setDstYield] = useState("5");
  const [noteRate, setNoteRate] = useState("6");
  const [fedCg, setFedCg] = useState("20");
  const [fedRecapture, setFedRecapture] = useState("25");
  const [caRate, setCaRate] = useState("13.3");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [w, d, p] = await Promise.all([
          fetch("/api/watchlists").then((r) => r.json()),
          fetch("/api/deals").then((r) => r.json()),
          fetch("/api/properties").then((r) => r.json()),
        ]);
        if (cancelled) return;
        setClients(w.clients ?? []);
        setDeals(d.deals ?? []);
        setProperties(p.properties ?? []);
        setClientId((current) => current || w.clients?.[0]?.id || "");
        const exampleDeal = (d.deals ?? []).find(
          (deal: Deal) =>
            deal.source === "example" && deal.property_type === "multifamily",
        );
        if (exampleDeal) {
          setSelected((current) =>
            current.length > 0 ? current : [`deal:${exampleDeal.id}`],
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const client = clients.find((c) => c.id === clientId) ?? null;
  const candidates = useMemo(() => {
    return [
      ...deals.map(dealToCandidate),
      ...properties
        .filter((p) => p.status !== "sold" && p.status !== "archived")
        .map(propertyToCandidate),
    ];
  }, [deals, properties]);

  function toggleCandidate(key: string) {
    setSelected((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 3) return [...prev.slice(1), key];
      return [...prev, key];
    });
  }

  const chosen = selected
    .map((key) => candidates.find((c) => c.key === key))
    .filter((c): c is Candidate => Boolean(c));

  const analysis = useMemo(() => {
    if (!client) return null;
    const equity = clientEquity(client);
    const horizon = Math.min(10, Math.max(5, Number(years) || 10));
    const stayLoan: LoanTerms = {
      amount: client.loan_balance,
      ratePct: Number(rate) || 0,
      amortYears: Number(amort) || 30,
      interestOnly,
    };
    const stayNoi = client.noi_annual ?? 0;
    const stayAds = annualDebtService(stayLoan);
    const stayCf = stayNoi - stayAds;
    const stayProj = projectProperty({
      price: client.sale_price,
      noi: stayNoi,
      equity,
      loan: stayLoan,
      years: horizon,
      rentGrowthPct: Number(rentGrowth) || 0,
      expenseGrowthPct: Number(expenseGrowth) || 0,
      appreciationPct: Number(appreciation) || 0,
    });

    const replacements = chosen.map((candidate) => {
      const loanAmount = reinvestAll
        ? Math.max(0, candidate.price - equity)
        : candidate.price * ((Number(ltv) || 0) / 100);
      const loan: LoanTerms = {
        amount: loanAmount,
        ratePct: Number(rate) || 0,
        amortYears: Number(amort) || 30,
        interestOnly,
      };
      const noi =
        candidate.noi_annual ??
        (candidate.cap_rate != null ? (candidate.cap_rate / 100) * candidate.price : 0);
      const ads = annualDebtService(loan);
      const equityNeeded = Math.max(0, candidate.price - loanAmount);
      const cf = noi - ads;
      const proj = projectProperty({
        price: candidate.price,
        noi,
        equity: equityNeeded,
        loan,
        years: horizon,
        rentGrowthPct: Number(rentGrowth) || 0,
        expenseGrowthPct: Number(expenseGrowth) || 0,
        appreciationPct: Number(appreciation) || 0,
      });
      const year1Paydown = proj[0]?.principalPaydown ?? 0;
      const year1App = candidate.price * ((Number(appreciation) || 0) / 100);
      return {
        candidate,
        noi,
        loanAmount,
        ads,
        cf,
        equityNeeded,
        cap: capRate(noi, candidate.price),
        coc: cashOnCash(cf, equityNeeded),
        roe: equityNeeded ? (cf / equityNeeded) * 100 : null,
        roeTotal: equityNeeded ? ((cf + year1Paydown + year1App) / equityNeeded) * 100 : null,
        dscr: ads ? noi / ads : null,
        boot: Math.max(0, equity - equityNeeded),
        extraCash: Math.max(0, equityNeeded - equity),
        debtOk: loanAmount + 1 >= (client.debt_needed ?? client.loan_balance),
        proj,
      };
    });

    const tax = saleTaxDrag({
      salePrice: client.sale_price,
      costBasis: client.cost_basis ?? client.sale_price,
      equity,
      federalCapGainsPct: Number(fedCg) || 0,
      federalRecapturePct: Number(fedRecapture) || 0,
      caRatePct: Number(caRate) || 0,
    });

    const stayPath = [
      { year: 0, equity },
      ...stayProj.map((row) => ({ year: row.year, equity: row.equity })),
    ];
    const replacePath = replacements[0]
      ? [
          { year: 0, equity: replacements[0].equityNeeded },
          ...replacements[0].proj.map((row) => ({ year: row.year, equity: row.equity })),
        ]
      : stayPath;
    const paths = [
      { name: "Stay put", points: stayPath },
      { name: "Replacement", points: replacePath },
      { name: "S&P 500", points: growFlat(tax.afterTaxEquity, Number(spReturn) || 0, horizon) },
      { name: "Treasuries / HYSA", points: growFlat(tax.afterTaxEquity, Number(cashRate) || 0, horizon) },
      { name: "DST", points: dstPath(equity, Number(dstYield) || 0, Number(appreciation) || 0, horizon) },
      { name: "Seller-carry note", points: notePath(equity, Number(noteRate) || 0, horizon) },
    ];

    return {
      equity,
      stayNoi,
      stayAds,
      stayCf,
      stayCap: capRate(stayNoi, client.sale_price),
      stayCoc: cashOnCash(stayCf, equity),
      stayRoe: equity ? (stayCf / equity) * 100 : null,
      stayDscr: stayAds ? stayNoi / stayAds : null,
      replacements,
      tax,
      paths,
      horizon,
      clock: exchangeClock(client.sale_closed_on),
    };
  }, [
    client,
    chosen,
    rate,
    amort,
    interestOnly,
    ltv,
    reinvestAll,
    years,
    rentGrowth,
    expenseGrowth,
    appreciation,
    spReturn,
    cashRate,
    dstYield,
    noteRate,
    fedCg,
    fedRecapture,
    caRate,
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="brand-mark text-4xl md:text-5xl">Exchange analysis</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          Compare the relinquished property with one to three candidates, then
          see how the same equity might grow in other vehicles. Estimates only —
          not tax, legal, or investment advice.
        </p>
      </div>

      {error ? <p className="text-sm font-medium text-[var(--bad)]">{error}</p> : null}

      <section className="panel rounded-2xl p-5 md:p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Watchlist client</span>
            <select className="field" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Horizon (years)</span>
            <input className="field" value={years} onChange={(e) => setYears(e.target.value)} />
          </label>
        </div>
        {client?.is_example ? (
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[var(--warn)]">
            Example data — invented figures, not a real client or listing
          </p>
        ) : null}
        {analysis?.clock ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            45-day identification: {analysis.clock.identificationDeadline} ({analysis.clock.daysToIdentify} days).
            180-day close: {analysis.clock.exchangeDeadline} ({analysis.clock.daysToClose} days).
          </p>
        ) : (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Add a sale close date on the watchlist to start the 45/180-day clock.
          </p>
        )}
        <div className="mt-4">
          <p className="text-sm font-semibold">Candidates (pick up to 3)</p>
          <div className="mt-2 flex max-h-48 flex-col gap-2 overflow-auto">
            {candidates.map((candidate) => (
              <label key={candidate.key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(candidate.key)}
                  onChange={() => toggleCandidate(candidate.key)}
                />
                <span>
                  {candidate.name} · {money(candidate.price)}
                  {candidate.is_example ? " · EXAMPLE" : ""}
                </span>
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="panel rounded-2xl p-5 md:p-6">
        <h2 className="brand-mark text-2xl">Financing and growth assumptions</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Num label="Interest rate %" value={rate} onChange={setRate} />
          <Num label="Amortization years" value={amort} onChange={setAmort} />
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Replacement LTV %</span>
            <input
              className="field"
              value={ltv}
              disabled={reinvestAll}
              onChange={(e) => setLtv(e.target.value)}
            />
            {reinvestAll ? (
              <span className="block text-xs text-[var(--muted)]">
                Used only when reinvest-all is off.
              </span>
            ) : null}
          </label>
          <label className="flex items-center gap-2 pt-7 text-sm font-semibold">
            <input type="checkbox" checked={interestOnly} onChange={(e) => setInterestOnly(e.target.checked)} />
            Interest-only
          </label>
          <label className="flex items-center gap-2 pt-7 text-sm font-semibold md:col-span-2">
            <input type="checkbox" checked={reinvestAll} onChange={(e) => setReinvestAll(e.target.checked)} />
            Reinvest all equity (size replacement debt to price − equity)
          </label>
          <Num label="Rent growth %" value={rentGrowth} onChange={setRentGrowth} />
          <Num label="Expense growth %" value={expenseGrowth} onChange={setExpenseGrowth} />
          <Num label="Appreciation %" value={appreciation} onChange={setAppreciation} />
        </div>
      </section>

      {client && analysis ? (
        <>
          <section className="panel overflow-x-auto rounded-2xl p-5">
            <h2 className="brand-mark text-2xl">Side-by-side</h2>
            <table className="mt-4 w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="text-[var(--muted)]">
                  <th className="pb-3 pr-3 font-semibold">Metric</th>
                  <th className="pb-3 pr-3 font-semibold">Relinquished</th>
                  {analysis.replacements.map((row) => (
                    <th key={row.candidate.key} className="pb-3 pr-3 font-semibold">
                      {row.candidate.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <Row label="Price / value" values={[money(client.sale_price), ...analysis.replacements.map((r) => money(r.candidate.price))]} />
                <Row label="NOI" values={[money(analysis.stayNoi), ...analysis.replacements.map((r) => money(r.noi))]} />
                <Row label="Loan amount" values={[money(client.loan_balance), ...analysis.replacements.map((r) => money(r.loanAmount))]} />
                <Row label="Annual debt service" values={[money(analysis.stayAds), ...analysis.replacements.map((r) => money(r.ads))]} />
                <Row label="Cash flow before tax" values={[money(analysis.stayCf), ...analysis.replacements.map((r) => money(r.cf))]} />
                <Row label="DSCR" values={[fmtNum(analysis.stayDscr), ...analysis.replacements.map((r) => fmtNum(r.dscr))]} />
                <Row label="Cap rate" values={[pct(analysis.stayCap), ...analysis.replacements.map((r) => pct(r.cap))]} />
                <Row label="Cash-on-cash" values={[pct(analysis.stayCoc), ...analysis.replacements.map((r) => pct(r.coc))]} />
                <Row label="ROE (cash flow / equity)" values={[pct(analysis.stayRoe), ...analysis.replacements.map((r) => pct(r.roe))]} />
                <Row label="ROE with paydown + appreciation" values={["—", ...analysis.replacements.map((r) => pct(r.roeTotal))]} />
                <Row label="Equity in / needed" values={[money(analysis.equity), ...analysis.replacements.map((r) => money(r.equityNeeded))]} />
                <Row label="Boot" values={["—", ...analysis.replacements.map((r) => money(r.boot))]} />
                <Row label="Additional cash needed" values={["—", ...analysis.replacements.map((r) => money(r.extraCash))]} />
                <Row
                  label="Debt replacement"
                  values={["Relinquished debt", ...analysis.replacements.map((r) => (r.debtOk ? "Stays whole" : "Short"))]}
                />
              </tbody>
            </table>
          </section>

          {analysis.replacements[0] ? (
            <section className="panel overflow-x-auto rounded-2xl p-5">
              <h2 className="brand-mark text-2xl">
                {analysis.horizon}-year projection · {analysis.replacements[0].candidate.name}
              </h2>
              <table className="mt-4 w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="text-[var(--muted)]">
                    <th className="pb-3 pr-3">Year</th>
                    <th className="pb-3 pr-3">NOI</th>
                    <th className="pb-3 pr-3">Cash flow</th>
                    <th className="pb-3 pr-3">Paydown</th>
                    <th className="pb-3 pr-3">Value</th>
                    <th className="pb-3">Equity</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.replacements[0].proj.map((row) => (
                    <tr key={row.year} className="hairline">
                      <td className="py-2 pr-3">{row.year}</td>
                      <td className="py-2 pr-3">{money(row.noi)}</td>
                      <td className="py-2 pr-3">{money(row.cashFlow)}</td>
                      <td className="py-2 pr-3">{money(row.principalPaydown)}</td>
                      <td className="py-2 pr-3">{money(row.propertyValue)}</td>
                      <td className="py-2">{money(row.equity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          <section className="panel rounded-2xl p-5 md:p-6">
            <h2 className="brand-mark text-2xl">Alternative uses of equity</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Stay-put, replacement, and DST / seller-carry paths keep the exchange
              equity working. Stocks and Treasuries assume a taxable sale first.
              Default S&amp;P assumption is 8.5% nominal, inside a 7–10% range you can edit.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Num label="S&P 500 expected return %" value={spReturn} onChange={setSpReturn} />
              <Num label="Treasury / HYSA rate %" value={cashRate} onChange={setCashRate} />
              <Num label="DST distribution yield %" value={dstYield} onChange={setDstYield} />
              <Num label="Seller-carry note rate %" value={noteRate} onChange={setNoteRate} />
              <Num label="Federal cap-gains rate %" value={fedCg} onChange={setFedCg} />
              <Num label="Federal recapture rate %" value={fedRecapture} onChange={setFedRecapture} />
              <Num label="California rate %" value={caRate} onChange={setCaRate} />
            </div>
            <div className="mt-4 rounded-xl border border-[var(--line)] bg-white/55 p-4 text-sm">
              <p className="font-semibold">Estimated tax drag if equity leaves a 1031</p>
              <p className="mt-1 text-[var(--muted)]">
                Estimate only, not tax advice. Gain {money(analysis.tax.gain)}, of which
                recapture base {money(analysis.tax.recaptureBase)} (defaults to 35% of gain
                when accumulated depreciation is unknown). Federal {money(analysis.tax.federalTax)},
                California {money(analysis.tax.caTax)}, total {money(analysis.tax.totalTax)}.
                After-tax equity {money(analysis.tax.afterTaxEquity)}.
              </p>
            </div>
            <EquityChart paths={analysis.paths} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="text-[var(--muted)]">
                    <th className="pb-3 pr-3">Year</th>
                    {analysis.paths.map((path) => (
                      <th key={path.name} className="pb-3 pr-3">{path.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analysis.paths[0].points.map((point, idx) => (
                    <tr key={point.year} className="hairline">
                      <td className="py-2 pr-3">{point.year}</td>
                      {analysis.paths.map((path) => (
                        <td key={path.name} className="py-2 pr-3">
                          {money(path.points[idx]?.equity)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}

function Num({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <input className="field" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Row({ label, values }: { label: string; values: string[] }) {
  return (
    <tr className="hairline">
      <td className="py-2 pr-3 font-medium">{label}</td>
      {values.map((value, idx) => (
        <td key={`${label}-${idx}`} className="py-2 pr-3">
          {value}
        </td>
      ))}
    </tr>
  );
}

function fmtNum(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return value.toFixed(2);
}

function EquityChart({
  paths,
}: {
  paths: { name: string; points: { year: number; equity: number }[] }[];
}) {
  const width = 720;
  const height = 280;
  const pad = 36;
  const maxYear = Math.max(...paths.flatMap((p) => p.points.map((pt) => pt.year)), 1);
  const maxEquity = Math.max(...paths.flatMap((p) => p.points.map((pt) => pt.equity)), 1);

  function x(year: number) {
    return pad + (year / maxYear) * (width - pad * 2);
  }
  function y(equity: number) {
    return height - pad - (equity / maxEquity) * (height - pad * 2);
  }

  return (
    <div className="mt-5 overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[320px]" role="img" aria-label="Projected equity growth">
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="rgba(20,33,43,0.2)" />
        <line x1={pad} y1={pad} x2={pad} y2={height - pad} stroke="rgba(20,33,43,0.2)" />
        {paths.map((path) => {
          const d = path.points
            .map((pt, i) => `${i === 0 ? "M" : "L"} ${x(pt.year)} ${y(pt.equity)}`)
            .join(" ");
          return (
            <path
              key={path.name}
              d={d}
              fill="none"
              stroke={PATH_COLORS[path.name] ?? "#14212b"}
              strokeWidth="2.5"
            />
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-3 text-xs">
        {paths.map((path) => (
          <span key={path.name} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: PATH_COLORS[path.name] }} />
            {path.name}
          </span>
        ))}
      </div>
    </div>
  );
}

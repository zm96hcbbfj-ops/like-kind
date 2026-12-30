"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { money, pct, titleCase } from "@/lib/format";
import { propertyEquity } from "@/lib/match";
import {
  PROPERTY_TYPES,
  type ExchangeMatch,
  type Property,
} from "@/lib/types";

type Props = {
  initialFromId?: string;
};

export function ExchangeClient({ initialFromId }: Props) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [fromId, setFromId] = useState(initialFromId ?? "");
  const [salePrice, setSalePrice] = useState("");
  const [debtPayoff, setDebtPayoff] = useState("");
  const [equity, setEquity] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [preferredStates, setPreferredStates] = useState("");
  const [preferredTypes, setPreferredTypes] = useState<string[]>([]);
  const [minCapRate, setMinCapRate] = useState("");
  const [maxPremium, setMaxPremium] = useState("40");
  const [matches, setMatches] = useState<ExchangeMatch[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/properties");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to load properties");
    setProperties(data.properties ?? []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    void load().catch((err) =>
      setError(err instanceof Error ? err.message : "Failed to load"),
    );
  }, [load]);

  useEffect(() => {
    if (!fromId || properties.length === 0) return;
    const selected = properties.find((p) => p.id === fromId);
    if (!selected) return;
    setSalePrice(String(selected.valuation_amount));
    setDebtPayoff(String(selected.debt_balance ?? 0));
    setEquity(String(propertyEquity(selected)));
    setPropertyType(String(selected.property_type));
  }, [fromId, properties]);

  const relinquished = useMemo(
    () => properties.find((p) => p.id === fromId) ?? null,
    [properties, fromId],
  );

  function toggleType(type: string) {
    setPreferredTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  }

  async function runMatch(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/exchange/match", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sale_price: salePrice,
          debt_payoff: debtPayoff || 0,
          equity: equity || null,
          property_type: propertyType || null,
          preferred_states: preferredStates,
          preferred_types: preferredTypes,
          min_cap_rate: minCapRate || null,
          max_value_premium_pct: maxPremium || 40,
          exclude_id: fromId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Match failed");
      setMatches(data.matches ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Match failed");
      setMatches(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="brand-mark text-4xl md:text-5xl">1031 Match</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          Enter the property your client is selling. LikeKind ranks replacements
          from your valuation book that trade equal-or-up in value and keep
          equity working.
        </p>
      </div>

      <form
        onSubmit={(e) => void runMatch(e)}
        className="panel fade-up rounded-2xl p-5 md:p-6"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">
              Relinquished property (optional)
            </span>
            <select
              className="field"
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
            >
              <option value="">Enter sale terms manually</option>
              {properties
                .filter((p) => p.status !== "archived")
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {money(p.valuation_amount)}
                  </option>
                ))}
            </select>
            {relinquished ? (
              <p className="text-xs text-[var(--muted)]">
                {relinquished.client_name
                  ? `Client: ${relinquished.client_name} · `
                  : ""}
                {[relinquished.city, relinquished.state]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            ) : null}
          </label>

          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Expected sale price</span>
            <input
              className="field"
              required
              inputMode="decimal"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder="15000000"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Debt to pay off</span>
            <input
              className="field"
              inputMode="decimal"
              value={debtPayoff}
              onChange={(e) => setDebtPayoff(e.target.value)}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Equity to reinvest</span>
            <input
              className="field"
              inputMode="decimal"
              value={equity}
              onChange={(e) => setEquity(e.target.value)}
              placeholder="Defaults to price − debt"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Current asset class</span>
            <select
              className="field"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
            >
              <option value="">Any</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {titleCase(t)}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">
              Preferred states (comma-separated)
            </span>
            <input
              className="field"
              value={preferredStates}
              onChange={(e) => setPreferredStates(e.target.value)}
              placeholder="CA, TX, AZ"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Min cap rate %</span>
            <input
              className="field"
              inputMode="decimal"
              value={minCapRate}
              onChange={(e) => setMinCapRate(e.target.value)}
              placeholder="5.5"
            />
            <span className="block text-xs text-[var(--muted)]">
              Hard filter — hides replacements below this floor (or with unknown cap).
            </span>
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">
              Max value premium vs. sale (%)
            </span>
            <input
              className="field max-w-xs"
              inputMode="decimal"
              value={maxPremium}
              onChange={(e) => setMaxPremium(e.target.value)}
            />
          </label>
        </div>

        <div className="mt-4">
          <p className="text-sm font-semibold">Preferred replacement types</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {PROPERTY_TYPES.map((t) => {
              const on = preferredTypes.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                    on
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--line)] bg-white/70 text-[var(--ink-soft)]"
                  }`}
                  onClick={() => toggleType(t)}
                >
                  {titleCase(t)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" disabled={busy} type="submit">
            {busy ? "Scoring…" : "Find replacements"}
          </button>
          {!loaded ? (
            <span className="text-sm text-[var(--muted)]">
              Loading your book…
            </span>
          ) : properties.length === 0 ? (
            <Link className="text-sm font-semibold text-[var(--accent)]" href="/inventory">
              Add valuations first →
            </Link>
          ) : (
            <span className="text-sm text-[var(--muted)]">
              Searching {properties.length} properties in your book
            </span>
          )}
        </div>
        {error ? (
          <p className="mt-3 text-sm font-medium text-[var(--bad)]">{error}</p>
        ) : null}
      </form>

      {matches ? (
        <section className="space-y-4 fade-up">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="brand-mark text-3xl">Ranked replacements</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {matches.length === 0
                  ? "No properties clear the equal-or-up value screen with your filters."
                  : `${matches.length} candidate${matches.length === 1 ? "" : "s"} that can support a like-kind trade.`}
              </p>
            </div>
          </div>

          {matches.length === 0 ? (
            <div className="panel rounded-2xl p-6 text-sm text-[var(--muted)]">
              Try raising the max premium, clearing preferred states/types, or
              adding more valuations to your book.
            </div>
          ) : (
            <div className="space-y-4">
              {matches.map((match, index) => (
                <article
                  key={match.property.id}
                  className="panel fade-up rounded-2xl p-5"
                  style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-xl font-semibold">
                          {match.property.name}
                        </h3>
                        <span className="rounded-md bg-[var(--ink)] px-2 py-0.5 text-xs font-semibold text-white">
                          #{index + 1}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {titleCase(match.property.property_type)}
                        {match.property.city || match.property.state
                          ? ` · ${[match.property.city, match.property.state].filter(Boolean).join(", ")}`
                          : ""}
                        {match.property.client_name
                          ? ` · ${match.property.client_name}`
                          : ""}
                      </p>
                    </div>
                    <div
                      className="score-ring"
                      style={
                        {
                          ["--p" as string]: match.score,
                        } as React.CSSProperties
                      }
                      title="Financial fit score"
                    >
                      {match.score}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Metric label="Replacement value" value={money(match.property.valuation_amount)} hint={`Δ ${money(match.valueDelta)}`} />
                    <Metric label="Equity needed" value={money(propertyEquity(match.property))} hint={match.additionalCashNeeded > 0 ? `+${money(match.additionalCashNeeded)} cash` : "Covered"} />
                    <Metric label="Debt on replace" value={money(match.property.debt_balance)} hint={`Δ ${money(match.debtDelta)}`} />
                    <Metric label="Cap rate" value={pct(match.property.cap_rate)} hint={titleCase(match.property.status)} />
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                        Why it fits
                      </p>
                      <ul className="mt-2 space-y-1 text-sm">
                        {match.reasons.map((r) => (
                          <li key={r}>• {r}</li>
                        ))}
                      </ul>
                    </div>
                    {match.warnings.length > 0 ? (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--warn)]">
                          Watch-outs
                        </p>
                        <ul className="mt-2 space-y-1 text-sm text-[var(--ink-soft)]">
                          {match.warnings.map((w) => (
                            <li key={w}>• {w}</li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--good)]">
                          Structure notes
                        </p>
                        <p className="mt-2 text-sm text-[var(--muted)]">
                          {match.additionalCashNeeded > 0
                            ? `Value trades equal or up, but closing needs about ${money(match.additionalCashNeeded)} more equity cash — confirm financing and QI timing with counsel.`
                            : "Value and equity screens look clean for a full deferral structure — confirm QI timing and identification rules with counsel."}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      className="btn btn-secondary text-sm"
                      href={`/inventory/${match.property.id}`}
                    >
                      Open valuation
                    </Link>
                    <Link
                      className="btn btn-secondary text-sm"
                      href={`/analyze?candidate=${encodeURIComponent(`property:${match.property.id}`)}`}
                    >
                      Analyze
                    </Link>
                    <span className="self-center text-xs text-[var(--muted)]">
                      Not tax advice — a desk tool for financial fit screening.
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-white/55 px-3 py-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
      <div className="text-xs text-[var(--muted)]">{hint}</div>
    </div>
  );
}

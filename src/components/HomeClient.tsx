"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { money, titleCase } from "@/lib/format";
import type { Property } from "@/lib/types";

export function HomeClient() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [viewerName, setViewerName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/properties");
        const data = await res.json();
        if (res.ok) {
          setProperties(data.properties ?? []);
          setViewerName(data.viewerName ?? "");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    const active = properties.filter(
      (p) => p.status !== "sold" && p.status !== "archived",
    );
    const totalValue = active.reduce(
      (sum, p) => sum + Number(p.valuation_amount || 0),
      0,
    );
    const types = new Set(active.map((p) => p.property_type));
    return {
      count: active.length,
      totalValue,
      types: types.size,
      recent: properties.slice(0, 4),
    };
  }, [properties]);

  return (
    <div className="space-y-8">
      <section className="fade-up relative overflow-hidden rounded-[1.6rem] border border-[var(--line)] bg-[var(--ink)] px-6 py-10 text-white md:px-10 md:py-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(circle at 85% 20%, rgba(196,92,38,0.55), transparent 35%), radial-gradient(circle at 10% 90%, rgba(31,111,106,0.45), transparent 40%), linear-gradient(135deg, rgba(255,255,255,0.05), transparent 40%)",
          }}
        />
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/65">
            Commercial exchange desk
          </p>
          <h1 className="brand-mark mt-3 text-5xl leading-[0.95] md:text-6xl">
            LikeKind
          </h1>
          <p className="mt-4 text-base text-white/80 md:text-lg">
            {viewerName
              ? `${viewerName}, upload the valuations you’ve already done.`
              : "Upload the valuations you’ve already done."}{" "}
            When a client would sell for the right replacement, keep a watchlist
            running and compare cash flow, NOI, debt service, and other uses of
            equity.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href="/exchange">
              Run a 1031 match
            </Link>
            <Link
              className="btn border border-white/25 bg-white/10 text-white hover:bg-white/15"
              href="/watchlists"
            >
              Open watchlists
            </Link>
            <Link
              className="btn border border-white/25 bg-white/10 text-white hover:bg-white/15"
              href="/alerts"
            >
              Review alerts
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Stat
          label="Active valuations"
          value={loading ? "…" : String(stats.count)}
          delay="fade-up-delay-1"
        />
        <Stat
          label="Book value"
          value={loading ? "…" : money(stats.totalValue)}
          delay="fade-up-delay-2"
        />
        <Stat
          label="Asset classes"
          value={loading ? "…" : String(stats.types)}
          delay="fade-up-delay-3"
        />
      </section>

      <section className="panel fade-up rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="brand-mark text-3xl">How brokers use it</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Three steps from your existing work product to a trade list.
            </p>
          </div>
        </div>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "Upload the book",
              d: "CSV or manual entry for past appraisals and broker opinions of value.",
            },
            {
              n: "02",
              t: "Frame the sale",
              d: "Price, debt payoff, and equity to reinvest — pick a property you already valued.",
            },
            {
              n: "03",
              t: "Trade equal or up",
              d: "Ranked replacements with value, equity, debt, and cap-rate screens.",
            },
          ].map((step) => (
            <li
              key={step.n}
              className="rounded-xl border border-[var(--line)] bg-white/55 p-4"
            >
              <div className="text-xs font-bold tracking-[0.16em] text-[var(--accent)]">
                {step.n}
              </div>
              <div className="mt-2 text-lg font-semibold">{step.t}</div>
              <p className="mt-1 text-sm text-[var(--muted)]">{step.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="brand-mark text-3xl">Recent valuations</h2>
          <Link
            href="/inventory"
            className="text-sm font-semibold text-[var(--accent)]"
          >
            View all →
          </Link>
        </div>
        {loading ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Loading…</p>
        ) : stats.recent.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[var(--line)] px-4 py-8 text-sm text-[var(--muted)]">
            Your book is empty. Load the sample commercial set or upload a CSV
            on the Valuations page.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--line)]">
            {stats.recent.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-sm text-[var(--muted)]">
                    {titleCase(p.property_type)}
                    {p.city || p.state
                      ? ` · ${[p.city, p.state].filter(Boolean).join(", ")}`
                      : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{money(p.valuation_amount)}</span>
                  <Link
                    className="btn btn-secondary px-2.5 py-1.5 text-xs"
                    href={`/exchange?from=${p.id}`}
                  >
                    Match
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  delay,
}: {
  label: string;
  value: string;
  delay: string;
}) {
  return (
    <div className={`panel ${delay} fade-up rounded-2xl p-5`}>
      <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
        {label}
      </div>
      <div className="brand-mark mt-2 text-3xl md:text-4xl">{value}</div>
    </div>
  );
}

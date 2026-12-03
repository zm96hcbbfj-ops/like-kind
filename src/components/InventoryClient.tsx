"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CsvUpload } from "@/components/CsvUpload";
import { money, pct, titleCase } from "@/lib/format";
import { propertyCapRate, propertyEquity } from "@/lib/match";
import type { Property } from "@/lib/types";

export function InventoryClient() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [error, setError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/properties");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load inventory");
      setProperties(data.properties ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((p) => {
      if (typeFilter !== "all" && p.property_type !== typeFilter) return false;
      if (!q) return true;
      const hay = [
        p.name,
        p.city,
        p.state,
        p.client_name,
        p.address,
        p.property_type,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [properties, query, typeFilter]);

  const types = useMemo(
    () =>
      Array.from(new Set(properties.map((p) => p.property_type))).sort(),
    [properties],
  );

  async function seedSample() {
    setSeeding(true);
    setError(null);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "seed_sample" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load sample book");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Seed failed");
    } finally {
      setSeeding(false);
    }
  }

  async function removeProperty(id: string) {
    if (!window.confirm("Remove this valuation from your book?")) return;
    const res = await fetch(`/api/properties/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Delete failed");
      return;
    }
    setProperties((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="brand-mark text-4xl md:text-5xl">Valuation book</h1>
          <p className="mt-2 max-w-2xl text-[var(--muted)]">
            Your past client valuations become the replacement inventory for
            future 1031 trades.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {properties.length === 0 ? (
            <button
              className="btn btn-teal"
              disabled={seeding}
              onClick={() => void seedSample()}
              type="button"
            >
              {seeding ? "Loading…" : "Load sample book"}
            </button>
          ) : null}
          <Link className="btn btn-primary" href="/inventory/new">
            Add valuation
          </Link>
        </div>
      </div>

      <CsvUpload onImported={load} />

      <div className="panel rounded-2xl p-5">
        <div className="flex flex-wrap gap-3">
          <input
            className="field max-w-md flex-1"
            placeholder="Search name, city, client…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="field max-w-xs"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All asset classes</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {titleCase(t)}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <p className="mt-4 text-sm font-medium text-[var(--bad)]">{error}</p>
        ) : null}

        {loading ? (
          <p className="mt-6 text-sm text-[var(--muted)]">Loading valuations…</p>
        ) : filtered.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
            <p className="font-semibold">No valuations yet</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Upload a CSV, add one manually, or load the sample commercial book.
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="text-[var(--muted)]">
                  <th className="pb-3 pr-3 font-semibold">Property</th>
                  <th className="pb-3 pr-3 font-semibold">Type</th>
                  <th className="pb-3 pr-3 font-semibold">Value</th>
                  <th className="pb-3 pr-3 font-semibold">Equity</th>
                  <th className="pb-3 pr-3 font-semibold">Cap</th>
                  <th className="pb-3 pr-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="hairline align-top">
                    <td className="py-3 pr-3">
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-[var(--muted)]">
                        {[p.city, p.state].filter(Boolean).join(", ") || "—"}
                        {p.client_name ? ` · ${p.client_name}` : ""}
                      </div>
                    </td>
                    <td className="py-3 pr-3">{titleCase(p.property_type)}</td>
                    <td className="py-3 pr-3">{money(p.valuation_amount)}</td>
                    <td className="py-3 pr-3">{money(propertyEquity(p))}</td>
                    <td className="py-3 pr-3">{pct(propertyCapRate(p))}</td>
                    <td className="py-3 pr-3">{titleCase(p.status)}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Link
                          className="btn btn-secondary px-2.5 py-1.5 text-xs"
                          href={`/inventory/${p.id}`}
                        >
                          Edit
                        </Link>
                        <Link
                          className="btn btn-secondary px-2.5 py-1.5 text-xs"
                          href={`/exchange?from=${p.id}`}
                        >
                          Match
                        </Link>
                        <button
                          className="btn btn-secondary px-2.5 py-1.5 text-xs"
                          type="button"
                          onClick={() => void removeProperty(p.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

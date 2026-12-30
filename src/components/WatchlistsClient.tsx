"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { money, titleCase } from "@/lib/format";
import { PROPERTY_TYPES, type WatchlistClient } from "@/lib/types";

const emptyForm = {
  name: "",
  relinquished_name: "",
  relinquished_address: "",
  relinquished_city: "",
  relinquished_state: "CA",
  relinquished_zip: "",
  property_type: "multifamily",
  sale_price: "",
  loan_balance: "",
  noi_annual: "",
  units: "",
  cost_basis: "",
  sale_closed_on: "",
  markets: "Oceanside, Carlsbad, Vista, San Marcos, North County, San Diego",
  price_min: "",
  price_max: "",
  units_min: "",
  units_max: "",
  min_cap_rate: "",
  max_price_per_unit: "",
  target_cash_on_cash: "",
  target_roe: "",
  debt_needed: "",
  notes: "",
};

export function WatchlistsClient() {
  const [clients, setClients] = useState<WatchlistClient[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [types, setTypes] = useState<string[]>(["multifamily"]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/watchlists");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to load watchlists");
    setClients(data.clients ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/watchlists");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load watchlists");
        if (!cancelled) setClients(data.clients ?? []);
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

  function set(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function startEdit(client: WatchlistClient) {
    setEditingId(client.id);
    setTypes(client.property_types);
    setForm({
      name: client.name,
      relinquished_name: client.relinquished_name,
      relinquished_address: client.relinquished_address,
      relinquished_city: client.relinquished_city,
      relinquished_state: client.relinquished_state,
      relinquished_zip: client.relinquished_zip,
      property_type: client.property_type,
      sale_price: String(client.sale_price ?? ""),
      loan_balance: String(client.loan_balance ?? ""),
      noi_annual: client.noi_annual == null ? "" : String(client.noi_annual),
      units: client.units == null ? "" : String(client.units),
      cost_basis: client.cost_basis == null ? "" : String(client.cost_basis),
      sale_closed_on: client.sale_closed_on ?? "",
      markets: client.markets.join(", "),
      price_min: client.price_min == null ? "" : String(client.price_min),
      price_max: client.price_max == null ? "" : String(client.price_max),
      units_min: client.units_min == null ? "" : String(client.units_min),
      units_max: client.units_max == null ? "" : String(client.units_max),
      min_cap_rate: client.min_cap_rate == null ? "" : String(client.min_cap_rate),
      max_price_per_unit:
        client.max_price_per_unit == null ? "" : String(client.max_price_per_unit),
      target_cash_on_cash:
        client.target_cash_on_cash == null ? "" : String(client.target_cash_on_cash),
      target_roe: client.target_roe == null ? "" : String(client.target_roe),
      debt_needed: client.debt_needed == null ? "" : String(client.debt_needed),
      notes: client.notes,
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = { ...form, property_types: types };
      const res = await fetch(
        editingId ? `/api/watchlists/${editingId}` : "/api/watchlists",
        {
          method: editingId ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setEditingId(null);
      setForm(emptyForm);
      setTypes(["multifamily"]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this watchlist client?")) return;
    const res = await fetch(`/api/watchlists/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Delete failed");
      return;
    }
    if (editingId === id) {
      setEditingId(null);
      setForm(emptyForm);
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="brand-mark text-4xl md:text-5xl">Exchange watchlists</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          Save each seller with the relinquished property and the replacement
          screen. New deals are scored against every watchlist.
        </p>
      </div>

      <form onSubmit={(e) => void save(e)} className="panel rounded-2xl p-5 md:p-6">
        <h2 className="brand-mark text-2xl">
          {editingId ? "Edit client" : "Add a seller"}
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Client name" value={form.name} onChange={(v) => set("name", v)} required />
          <Field label="Relinquished property" value={form.relinquished_name} onChange={(v) => set("relinquished_name", v)} />
          <Field label="Street" value={form.relinquished_address} onChange={(v) => set("relinquished_address", v)} />
          <Field label="City" value={form.relinquished_city} onChange={(v) => set("relinquished_city", v)} />
          <Field label="Sale price / value" value={form.sale_price} onChange={(v) => set("sale_price", v)} required />
          <Field label="Loan balance" value={form.loan_balance} onChange={(v) => set("loan_balance", v)} />
          <Field label="Annual NOI" value={form.noi_annual} onChange={(v) => set("noi_annual", v)} />
          <Field label="Units" value={form.units} onChange={(v) => set("units", v)} />
          <Field label="Cost basis (for tax-drag estimates)" value={form.cost_basis} onChange={(v) => set("cost_basis", v)} />
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Sale close date (starts 45/180 clock)</span>
            <input className="field" type="date" value={form.sale_closed_on} onChange={(e) => set("sale_closed_on", e.target.value)} />
          </label>
          <Field label="Markets / areas (comma-separated)" value={form.markets} onChange={(v) => set("markets", v)} />
          <Field label="Min price" value={form.price_min} onChange={(v) => set("price_min", v)} />
          <Field label="Max price" value={form.price_max} onChange={(v) => set("price_max", v)} />
          <Field label="Min units" value={form.units_min} onChange={(v) => set("units_min", v)} />
          <Field label="Max units" value={form.units_max} onChange={(v) => set("units_max", v)} />
          <Field label="Min cap rate %" value={form.min_cap_rate} onChange={(v) => set("min_cap_rate", v)} />
          <Field label="Max price / unit" value={form.max_price_per_unit} onChange={(v) => set("max_price_per_unit", v)} />
          <Field label="Target cash-on-cash %" value={form.target_cash_on_cash} onChange={(v) => set("target_cash_on_cash", v)} />
          <Field label="Target ROE %" value={form.target_roe} onChange={(v) => set("target_roe", v)} />
          <Field label="Debt needed to stay whole" value={form.debt_needed} onChange={(v) => set("debt_needed", v)} />
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">Notes</span>
            <textarea className="field min-h-20" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </label>
        </div>
        <div className="mt-4">
          <p className="text-sm font-semibold">Replacement property types</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {PROPERTY_TYPES.map((t) => {
              const on = types.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold ${
                    on
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--line)] bg-white/70"
                  }`}
                  onClick={() =>
                    setTypes((prev) =>
                      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t],
                    )
                  }
                >
                  {titleCase(t)}
                </button>
              );
            })}
          </div>
        </div>
        {error ? <p className="mt-3 text-sm font-medium text-[var(--bad)]">{error}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={busy} type="submit">
            {busy ? "Saving…" : editingId ? "Update watchlist" : "Save watchlist"}
          </button>
          {editingId ? (
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      <section className="space-y-3">
        {clients.map((client) => (
          <article key={client.id} className="panel rounded-2xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-semibold">{client.name}</h3>
                {client.is_example ? (
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[var(--warn)]">
                    Example data — invented figures, not a real client
                  </p>
                ) : null}
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {client.relinquished_name || "Relinquished property"} · {money(client.sale_price)} ·{" "}
                  {client.units ?? "—"} units · NOI {money(client.noi_annual)}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Watching {client.property_types.map(titleCase).join(", ") || "any type"} in{" "}
                  {client.markets.join(", ") || "any market"}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {client.price_min != null || client.price_max != null
                    ? `Price ${client.price_min != null ? money(client.price_min) : "any"}–${client.price_max != null ? money(client.price_max) : "any"} · `
                    : ""}
                  {client.units_min != null || client.units_max != null
                    ? `${client.units_min ?? "any"}–${client.units_max ?? "any"} units · `
                    : ""}
                  {client.min_cap_rate != null ? `min cap ${client.min_cap_rate}% · ` : ""}
                  {client.target_cash_on_cash != null ? `CoC ${client.target_cash_on_cash}% · ` : ""}
                  {client.target_roe != null ? `ROE ${client.target_roe}%` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link className="btn btn-secondary text-sm" href={`/analyze?client=${client.id}`}>
                  Analyze
                </Link>
                <button className="btn btn-secondary text-sm" type="button" onClick={() => startEdit(client)}>
                  Edit
                </button>
                <button className="btn btn-secondary text-sm" type="button" onClick={() => void remove(client.id)}>
                  Remove
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="space-y-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <input
        className="field"
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

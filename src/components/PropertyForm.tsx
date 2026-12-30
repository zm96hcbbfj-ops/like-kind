"use client";

import { useState } from "react";
import { PROPERTY_STATUSES, PROPERTY_TYPES, type Property } from "@/lib/types";

type Props = {
  initial?: Partial<Property>;
  submitLabel: string;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
};

const empty = {
  name: "",
  address: "",
  city: "",
  state: "",
  zip: "",
  property_type: "industrial",
  valuation_amount: "",
  valuation_date: "",
  noi_annual: "",
  debt_balance: "",
  equity_estimate: "",
  square_feet: "",
  occupancy_pct: "",
  year_built: "",
  units: "",
  client_name: "",
  notes: "",
  status: "inventory",
};

export function PropertyForm({ initial, submitLabel, onSubmit }: Props) {
  const [form, setForm] = useState({
    ...empty,
    ...Object.fromEntries(
      Object.entries(initial ?? {}).map(([k, v]) => [
        k,
        v == null ? "" : String(v),
      ]),
    ),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        ...form,
        valuation_amount: form.valuation_amount,
        debt_balance: form.debt_balance || 0,
        noi_annual: form.noi_annual || null,
        equity_estimate: form.equity_estimate || null,
        square_feet: form.square_feet || null,
        occupancy_pct: form.occupancy_pct || null,
        year_built: form.year_built || null,
        units: form.units || null,
        valuation_date: form.valuation_date || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold">Property name</span>
          <input
            className="field"
            required
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Harbor Logistics Center"
          />
        </label>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold">Street address</span>
          <input
            className="field"
            value={form.address}
            onChange={(e) => set("address", e.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">City</span>
          <input
            className="field"
            value={form.city}
            onChange={(e) => set("city", e.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">State</span>
            <input
              className="field"
              value={form.state}
              onChange={(e) => set("state", e.target.value.toUpperCase())}
              maxLength={2}
              placeholder="CA"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">ZIP</span>
            <input
              className="field"
              value={form.zip}
              onChange={(e) => set("zip", e.target.value)}
            />
          </label>
        </div>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Asset class</span>
          <select
            className="field"
            value={form.property_type}
            onChange={(e) => set("property_type", e.target.value)}
          >
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Status</span>
          <select
            className="field"
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            {PROPERTY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Valuation / price</span>
          <input
            className="field"
            required
            inputMode="decimal"
            value={form.valuation_amount}
            onChange={(e) => set("valuation_amount", e.target.value)}
            placeholder="18500000"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Valuation date</span>
          <input
            className="field"
            type="date"
            value={form.valuation_date}
            onChange={(e) => set("valuation_date", e.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Annual NOI</span>
          <input
            className="field"
            inputMode="decimal"
            value={form.noi_annual}
            onChange={(e) => set("noi_annual", e.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Debt balance</span>
          <input
            className="field"
            inputMode="decimal"
            value={form.debt_balance}
            onChange={(e) => set("debt_balance", e.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Equity estimate</span>
          <input
            className="field"
            inputMode="decimal"
            value={form.equity_estimate}
            onChange={(e) => set("equity_estimate", e.target.value)}
            placeholder="Auto = value − debt"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Square feet</span>
          <input
            className="field"
            inputMode="decimal"
            value={form.square_feet}
            onChange={(e) => set("square_feet", e.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Occupancy %</span>
          <input
            className="field"
            inputMode="decimal"
            value={form.occupancy_pct}
            onChange={(e) => set("occupancy_pct", e.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Units</span>
          <input
            className="field"
            inputMode="numeric"
            value={form.units}
            onChange={(e) => set("units", e.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Year built</span>
          <input
            className="field"
            inputMode="numeric"
            value={form.year_built}
            onChange={(e) => set("year_built", e.target.value)}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Client</span>
          <input
            className="field"
            value={form.client_name}
            onChange={(e) => set("client_name", e.target.value)}
          />
        </label>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold">Notes</span>
          <textarea
            className="field min-h-24"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </label>
      </div>
      {error ? (
        <p className="text-sm font-medium text-[var(--bad)]">{error}</p>
      ) : null}
      <button className="btn btn-primary" disabled={busy} type="submit">
        {busy ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}

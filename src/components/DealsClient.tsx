"use client";

import { useCallback, useEffect, useState } from "react";
import { DEAL_CSV_TEMPLATE, parseDealCsv } from "@/lib/deal-csv";
import { money, pct, titleCase } from "@/lib/format";
import { PROPERTY_TYPES, type Deal } from "@/lib/types";

const empty = {
  name: "",
  address: "",
  city: "",
  state: "CA",
  zip: "",
  property_type: "multifamily",
  asking_price: "",
  units: "",
  cap_rate: "",
  noi_annual: "",
  rents_annual: "",
  source: "manual",
  url: "",
  found_at: "",
  market_status: "on_market",
  notes: "",
};

export function DealsClient() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/deals");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to load deals");
    setDeals(data.deals ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/deals");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load deals");
        if (!cancelled) setDeals(data.deals ?? []);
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

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setForm(empty);
      setMessage(
        data.updated
          ? "Updated an existing deal with the same address."
          : "Deal saved and scored against watchlists.",
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const { deals: rows, errors } = parseDealCsv(await file.text());
      if (rows.length === 0) throw new Error(errors[0] || "No valid rows");
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ deals: rows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setMessage(
        `Imported ${data.created} new and updated ${data.updated} existing deal${
          data.created + data.updated === 1 ? "" : "s"
        }${errors.length ? ` (${errors.length} skipped)` : ""}.`,
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this deal?")) return;
    await fetch(`/api/deals/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="brand-mark text-4xl md:text-5xl">Deal intake</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          Add on-market listings and off-market leads beside the valuation book.
          Duplicate street addresses update the existing deal.
        </p>
      </div>

      <form onSubmit={(e) => void save(e)} className="panel rounded-2xl p-5 md:p-6">
        <h2 className="brand-mark text-2xl">Add a deal</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Name" value={form.name} onChange={(v) => set("name", v)} required />
          <Field label="Asking price" value={form.asking_price} onChange={(v) => set("asking_price", v)} required />
          <Field label="Address" value={form.address} onChange={(v) => set("address", v)} />
          <Field label="City" value={form.city} onChange={(v) => set("city", v)} />
          <Field label="State" value={form.state} onChange={(v) => set("state", v)} />
          <Field label="ZIP" value={form.zip} onChange={(v) => set("zip", v)} />
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Type</span>
            <select className="field" value={form.property_type} onChange={(e) => set("property_type", e.target.value)}>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>{titleCase(t)}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Market status</span>
            <select className="field" value={form.market_status} onChange={(e) => set("market_status", e.target.value)}>
              <option value="on_market">On market</option>
              <option value="off_market">Off market</option>
            </select>
          </label>
          <Field label="Units" value={form.units} onChange={(v) => set("units", v)} />
          <Field label="Cap rate %" value={form.cap_rate} onChange={(v) => set("cap_rate", v)} />
          <Field label="Annual NOI" value={form.noi_annual} onChange={(v) => set("noi_annual", v)} />
          <Field label="Annual rents" value={form.rents_annual} onChange={(v) => set("rents_annual", v)} />
          <Field label="Source" value={form.source} onChange={(v) => set("source", v)} />
          <Field label="URL" value={form.url} onChange={(v) => set("url", v)} />
          <label className="space-y-1.5">
            <span className="text-sm font-semibold">Date found</span>
            <input className="field" type="date" value={form.found_at} onChange={(e) => set("found_at", e.target.value)} />
          </label>
          <label className="space-y-1.5 md:col-span-2">
            <span className="text-sm font-semibold">Notes</span>
            <textarea className="field min-h-20" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </label>
        </div>
        <button className="btn btn-primary mt-4" disabled={busy} type="submit">
          {busy ? "Saving…" : "Save deal"}
        </button>
      </form>

      <div className="panel rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="brand-mark text-2xl">CSV upload</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Required columns: name and asking_price. Address is used to de-dupe.
            </p>
          </div>
          <a
            className="btn btn-secondary text-sm"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(DEAL_CSV_TEMPLATE)}`}
            download="like-kind-deals-template.csv"
          >
            Download template
          </a>
        </div>
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] bg-white/50 px-4 py-8 text-center">
          <span className="text-sm font-semibold">{busy ? "Importing…" : "Choose deal CSV"}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {message ? <p className="text-sm font-medium text-[var(--good)]">{message}</p> : null}
      {error ? <p className="text-sm font-medium text-[var(--bad)]">{error}</p> : null}

      <section className="panel rounded-2xl p-5">
        <h2 className="brand-mark text-2xl">Open deals</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="text-[var(--muted)]">
                <th className="pb-3 pr-3 font-semibold">Deal</th>
                <th className="pb-3 pr-3 font-semibold">Price</th>
                <th className="pb-3 pr-3 font-semibold">Units</th>
                <th className="pb-3 pr-3 font-semibold">Cap</th>
                <th className="pb-3 pr-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold" />
              </tr>
            </thead>
            <tbody>
              {deals.map((deal) => (
                <tr key={deal.id} className="hairline align-top">
                  <td className="py-3 pr-3">
                    <div className="font-semibold">{deal.name}</div>
                    <div className="text-[var(--muted)]">
                      {[deal.city, deal.state].filter(Boolean).join(", ")} · {deal.source}
                      {deal.source === "example" ? " · EXAMPLE DATA" : ""}
                    </div>
                  </td>
                  <td className="py-3 pr-3">{money(deal.asking_price)}</td>
                  <td className="py-3 pr-3">{deal.units ?? "—"}</td>
                  <td className="py-3 pr-3">{pct(deal.cap_rate)}</td>
                  <td className="py-3 pr-3">{titleCase(deal.market_status)}</td>
                  <td className="py-3">
                    <button className="btn btn-secondary px-2.5 py-1.5 text-xs" type="button" onClick={() => void remove(deal.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
      <input className="field" required={required} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

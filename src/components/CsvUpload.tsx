"use client";

import { useState } from "react";
import { CSV_TEMPLATE, parsePropertyCsv } from "@/lib/csv";

type Props = {
  onImported: () => Promise<void> | void;
};

export function CsvUpload({ onImported }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const text = await file.text();
      const { properties, errors } = parsePropertyCsv(text);
      if (properties.length === 0) {
        throw new Error(errors[0] || "No valid rows found.");
      }
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ properties }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setMessage(
        `Imported ${data.properties.length} valuation${data.properties.length === 1 ? "" : "s"}${
          errors.length ? ` (${errors.length} row${errors.length === 1 ? "" : "s"} skipped)` : ""
        }.`,
      );
      await onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="brand-mark text-2xl">Upload valuations</h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--muted)]">
            Drop a CSV of past appraisals or broker opinions of value. Required
            columns: name and valuation_amount (aliases like property_name /
            value work too).
          </p>
        </div>
        <a
          className="btn btn-secondary text-sm"
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`}
          download="like-kind-template.csv"
        >
          Download template
        </a>
      </div>
      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] bg-white/50 px-4 py-8 text-center transition hover:border-[var(--accent)]">
        <span className="text-sm font-semibold">
          {busy ? "Importing…" : "Choose CSV file"}
        </span>
        <span className="mt-1 text-xs text-[var(--muted)]">
          or drag a export from your valuation workbook
        </span>
        <input
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />
      </label>
      {message ? (
        <p className="mt-3 text-sm font-medium text-[var(--good)]">{message}</p>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm font-medium text-[var(--bad)]">{error}</p>
      ) : null}
    </div>
  );
}

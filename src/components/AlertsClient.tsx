"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { money, pct, titleCase } from "@/lib/format";
import type { DealAlert } from "@/lib/types";

export function AlertsClient() {
  const [alerts, setAlerts] = useState<DealAlert[]>([]);
  const [filter, setFilter] = useState<"open" | "saved" | "all">("open");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const query =
      filter === "saved" ? "?saved=1" : filter === "all" ? "?dismissed=1" : "";
    const res = await fetch(`/api/alerts${query}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to load alerts");
    setAlerts(data.alerts ?? []);
  }, [filter]);

  useEffect(() => {
    let cancelled = false;
    const query =
      filter === "saved" ? "?saved=1" : filter === "all" ? "?dismissed=1" : "";
    void (async () => {
      try {
        const res = await fetch(`/api/alerts${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load alerts");
        if (!cancelled) setAlerts(data.alerts ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filter]);

  async function patch(id: string, body: Record<string, boolean>) {
    const res = await fetch(`/api/alerts/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Update failed");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="brand-mark text-4xl md:text-5xl">Match alerts</h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          New or changed deals are scored against every watchlist. Unread matches
          stay here until you save or dismiss them.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["open", "saved", "all"] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={`btn text-sm ${filter === key ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setFilter(key)}
          >
            {key === "open" ? "Inbox" : key === "saved" ? "Saved" : "All"}
          </button>
        ))}
      </div>

      {error ? <p className="text-sm font-medium text-[var(--bad)]">{error}</p> : null}

      {alerts.length === 0 ? (
        <div className="panel rounded-2xl p-6 text-sm text-[var(--muted)]">
          No alerts in this view. Add a deal or wait for the scanner to post one.
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <article
              key={alert.id}
              className={`panel rounded-2xl p-5 ${alert.unread ? "ring-1 ring-[var(--accent)]" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                    {alert.client_name}
                    {alert.is_example ? " · EXAMPLE DATA" : ""}
                    {alert.unread ? " · Unread" : ""}
                    {alert.saved ? " · Saved" : ""}
                    {alert.dismissed ? " · Dismissed" : ""}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold">{alert.candidate_name}</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {[alert.candidate_city, alert.candidate_state].filter(Boolean).join(", ")}
                    {alert.market_status ? ` · ${titleCase(alert.market_status)}` : ""}
                    {alert.source ? ` · ${alert.source}` : ""}
                  </p>
                </div>
                <div className="score-ring" style={{ ["--p" as string]: alert.score } as React.CSSProperties}>
                  {alert.score}
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <Metric label="Asking / value" value={money(alert.asking_price)} />
                <Metric label="Units" value={alert.units == null ? "—" : String(alert.units)} />
                <Metric label="Cap rate" value={pct(alert.cap_rate)} />
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Why it matched</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {alert.reasons.map((reason) => (
                      <li key={reason}>• {reason}</li>
                    ))}
                  </ul>
                </div>
                {alert.warnings.length > 0 ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--warn)]">Watch-outs</p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {alert.warnings.map((warning) => (
                        <li key={warning}>• {warning}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  className="btn btn-secondary text-sm"
                  href={`/analyze?client=${alert.client_id}&candidate=${encodeURIComponent(alert.candidate_key)}`}
                >
                  Analyze
                </Link>
                {alert.unread ? (
                  <button className="btn btn-secondary text-sm" type="button" onClick={() => void patch(alert.id, { unread: false })}>
                    Mark read
                  </button>
                ) : null}
                <button
                  className="btn btn-secondary text-sm"
                  type="button"
                  onClick={() => void patch(alert.id, { saved: !alert.saved, unread: false })}
                >
                  {alert.saved ? "Unsave" : "Save"}
                </button>
                {!alert.dismissed ? (
                  <button
                    className="btn btn-secondary text-sm"
                    type="button"
                    onClick={() => void patch(alert.id, { dismissed: true, unread: false })}
                  >
                    Dismiss
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-white/55 px-3 py-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}

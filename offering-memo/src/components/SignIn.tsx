"use client";
import { useState } from "react";
import { send } from "./api";

export default function SignIn({ broker, company, privacy, isExample }: { broker: string; company: string; privacy: string; isExample: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await send("/api/session", Object.fromEntries(new FormData(e.currentTarget)));
      window.location.reload();
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <main className="gate">
      <div className="gate-brand">
        <p className="eyebrow">{company}</p>
        <h1>Private Offering Memorandum</h1>
        <p>Presented by {broker}</p>
        {isExample && <span className="badge-example">Example listing with sample data</span>}
      </div>
      <form className="gate-card" onSubmit={submit}>
        <h2>View the offering</h2>
        <p className="muted">Enter your details to open the full memorandum.</p>
        <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
        <label>Phone<input name="phone" type="tel" autoComplete="tel" required maxLength={40} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary wide" disabled={busy}>{busy ? "Opening…" : "View offering"}</button>
        <p className="privacy"><strong>Privacy notice.</strong> {privacy}</p>
      </form>
    </main>
  );
}

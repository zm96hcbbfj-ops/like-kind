"use client";
import { useEffect, useState } from "react";

const IDLE_MS = 3 * 60 * 1000;
const st = { visitId: "", starting: false, pending: {} as Record<string, number> };

/** Records the visit and seconds spent in the section at the middle of the screen. */
export function useTracking() {
  const [active, setActive] = useState("overview");

  useEffect(() => {
    let lastInput = Date.now();
    const post = (body: unknown, keepalive = false) =>
      fetch("/api/track", { method: "POST", keepalive, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const start = () => {
      if (st.starting) return;
      st.starting = true;
      post({}).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) st.visitId = d.visitId; }).catch(() => {}).finally(() => { st.starting = false; });
    };
    if (!st.visitId) start();

    const current = () => {
      const mid = window.innerHeight * 0.45;
      const els = document.querySelectorAll<HTMLElement>("[data-section]");
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && els.length) return els[els.length - 1].dataset.section!;
      for (const el of els) { const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) return el.dataset.section!; }
      return null;
    };
    const flush = () => {
      const seconds = st.pending;
      if (!st.visitId || !Object.keys(seconds).length) return;
      st.pending = {};
      post({ visitId: st.visitId, seconds }, true).catch(() => {});
    };
    let ticks = 0;
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || Date.now() - lastInput > IDLE_MS) return;
      const id = current();
      if (id) st.pending[id] = (st.pending[id] ?? 0) + 1;
      if (++ticks % 10 === 0) flush();
    }, 1000);
    const onInput = () => {
      if (Date.now() - lastInput > 30 * 60 * 1000) start();
      lastInput = Date.now();
    };
    const onScroll = () => { onInput(); const id = current(); if (id) setActive(id); };
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    const evs = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
    evs.forEach((e) => window.addEventListener(e, onInput, { passive: true }));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(timer); flush();
      evs.forEach((e) => window.removeEventListener(e, onInput));
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  return active;
}

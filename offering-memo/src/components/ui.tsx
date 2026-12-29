"use client";
import { useEffect, useRef } from "react";
import type { SectionId } from "@/lib/sections";

export function Section({ id, kicker, title, children, alt }: { id: SectionId; kicker: string; title: string; children: React.ReactNode; alt?: boolean }) {
  return (
    <section id={id} data-section={id} className={`section${alt ? " alt" : ""}`}>
      <div className="inner">
        <p className="eyebrow">{kicker}</p>
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: string }) {
  return <div className={`stat ${tone ?? ""}`}><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>;
}

export function Chips<T extends string>({ options, value, onChange, label }: { options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map(([v, t]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className={`modal${wide ? " wide" : ""}`} aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="modal-body">
        <div className="modal-head"><h3>{title}</h3><button className="x" onClick={onClose} aria-label="Close">×</button></div>
        {children}
      </div>
    </dialog>
  );
}

// Photos come from an access-checked route, so next/image optimization doesn't apply.
// eslint-disable-next-line @next/next/no-img-element
export const Img = (p: React.ImgHTMLAttributes<HTMLImageElement> & { alt: string }) => <img loading="lazy" {...p} alt={p.alt} />;

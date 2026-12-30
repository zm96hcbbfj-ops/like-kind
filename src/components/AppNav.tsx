"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  { href: "/", label: "Desk" },
  { href: "/inventory", label: "Valuations" },
  { href: "/exchange", label: "1031 Match" },
  { href: "/watchlists", label: "Watchlists" },
  { href: "/deals", label: "Deals" },
  { href: "/alerts", label: "Alerts" },
  { href: "/analyze", label: "Analyze" },
];

export function AppNav() {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/alerts?unread=1")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setUnread(Number(data.unread ?? 0));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <header className="app-shell pt-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Link href="/" className="group">
          <div className="brand-mark text-3xl text-[var(--ink)] transition-colors group-hover:text-[var(--accent)] md:text-4xl">
            LikeKind
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Always-on 1031 deal desk for commercial brokers
          </p>
        </Link>
        <nav className="flex flex-wrap gap-2">
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "nav-link-active"
                    : "text-[var(--ink-soft)] hover:bg-white/60"
                }`}
              >
                {link.label}
                {link.href === "/alerts" && unread > 0 ? (
                  <span className="ml-1.5 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] text-white">
                    {unread}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

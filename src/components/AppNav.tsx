"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Desk" },
  { href: "/inventory", label: "Valuations" },
  { href: "/exchange", label: "1031 Match" },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="app-shell pt-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Link href="/" className="group">
          <div className="brand-mark text-3xl text-[var(--ink)] transition-colors group-hover:text-[var(--accent)] md:text-4xl">
            LikeKind
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            1031 exchange desk for commercial brokers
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
                    ? "bg-[var(--ink)] text-white"
                    : "text-[var(--ink-soft)] hover:bg-white/60"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

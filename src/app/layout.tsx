import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans } from "next/font/google";
import { AppNav } from "@/components/AppNav";
import "./globals.css";

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const body = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "LikeKind — 1031 exchange desk",
  description:
    "Upload commercial property valuations and find financially sensible 1031 exchange replacements.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppNav />
        <main className="app-shell flex-1 pb-16 pt-2">{children}</main>
        <footer className="app-shell pb-8 text-xs text-[var(--muted)]">
          LikeKind screens financial fit for discussion with your QI and tax
          counsel. It is not tax, legal, or investment advice.
        </footer>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { listing } from "@/lib/listing";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";

const display = Fraunces({ variable: "--font-display", subsets: ["latin"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: `Offering Memorandum | ${listing.broker.company}`,
  description: `Private offering memorandum from ${listing.broker.name}, ${listing.broker.company}.`,
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#12343b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}

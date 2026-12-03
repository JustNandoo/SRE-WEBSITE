import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { ORG } from "@/lib/config";
import "./globals.css";

const font = Bricolage_Grotesque({ subsets: ["latin"], display: "swap" });
export const metadata: Metadata = { title: `${ORG.title} · ${ORG.short}`, description: ORG.title, robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b3d2e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="id"><body className={font.className}>{children}</body></html>);
}

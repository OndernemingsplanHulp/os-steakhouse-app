import type { Metadata, Viewport } from "next";
import { LETTER } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "OS Steakhouse",
  description: "Interne applicatie van OS Steakhouse",
  robots: { index: false, follow: false },
  // iPad/iPhone: titel en statusbalk als de app vanaf het beginscherm opent (icoon: apple-icon.png).
  appleWebApp: { capable: true, title: "OS Steakhouse", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#0a1114",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nl" className={LETTER}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

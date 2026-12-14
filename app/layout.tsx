// File 50 — app/layout.tsx
// What it does: the root layout: font, page title, and the toast area. Wraps every page.

import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

// Inter for every screen (English and Roman Urdu). One variable file covers 400–700.
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "MindGuard AI", template: "%s · MindGuard AI" },
  description: "A 24/7 companion for COMSATS students, with a real counselor when it matters.",
};

export const viewport: Viewport = {
  themeColor: "#f7f4f2",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        {children}
        <Toaster position="top-center" toastOptions={{ style: { borderRadius: 16, border: "1px solid var(--line)", color: "var(--ink)", fontFamily: "var(--font-sans)" } }} />
      </body>
    </html>
  );
}

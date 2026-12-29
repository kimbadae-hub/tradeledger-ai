import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TradeLedger AI — Trading Journal, P&L & Market Alerts",
  description:
    "Track your trading journey: journal every trade, measure P&L and R-multiples, connect MetaTrader 5, follow live markets and get an AI coach that documents your trades.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

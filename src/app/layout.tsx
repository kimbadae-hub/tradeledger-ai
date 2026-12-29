import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import PWARegister from "@/components/PWARegister";
import "./globals.css";

export const metadata: Metadata = {
  title: "Traderledger — Trading Journal, P&L & Market Alerts",
  description:
    "Track your trading journey: journal every trade, measure P&L and R-multiples, connect MetaTrader 5, follow live markets and get an AI coach that documents your trades.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Traderledger",
  },
  applicationName: "Traderledger",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#05070d",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        <PWARegister />
      </body>
    </html>
  );
}

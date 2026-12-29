"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

const ICONS: Record<string, ReactNode> = {
  dashboard: (
    <path d="M3 12h4l2.5-7 4 14 2.5-7h5" strokeLinecap="round" strokeLinejoin="round" />
  ),
  trades: (
    <>
      <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
    </>
  ),
  rules: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" strokeLinecap="round" />
      <path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  ai: (
    <>
      <path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3z" strokeLinejoin="round" />
      <path d="M18 15l.9 2.2L21 18l-2.1.8L18 21l-.9-2.2L15 18l2.1-.8L18 15z" strokeLinejoin="round" />
    </>
  ),
  charts: (
    <>
      <path d="M4 19V5M4 19h16" strokeLinecap="round" />
      <path d="M8 15l3-4 3 2 4-6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  alerts: (
    <>
      <path d="M18 15V10a6 6 0 10-12 0v5l-1.5 2.5h15L18 15z" strokeLinejoin="round" />
      <path d="M10 20a2 2 0 004 0" strokeLinecap="round" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" strokeLinecap="round" />
    </>
  ),
};

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/trades", label: "Trade journal", icon: "trades" },
  { href: "/rules", label: "Rules", icon: "rules" },
  { href: "/ai", label: "AI coach", icon: "ai" },
  { href: "/charts", label: "Live charts", icon: "charts" },
  { href: "/alerts", label: "Price alerts", icon: "alerts" },
  { href: "/settings", label: "MT5 & settings", icon: "settings" },
];

function Icon({ name }: { name: string }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="shrink-0"
    >
      {ICONS[name]}
    </svg>
  );
}

export default function AppShell({
  user,
  children,
}: {
  user: { name: string; email: string; stage: string };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const logout = async () => {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen">
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-[236px] flex-col border-r border-[var(--border)] bg-[rgba(6,9,17,0.72)] backdrop-blur-xl px-3 py-5">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2 mb-6">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#6366f1] to-[#22d3ee] text-[#04070f] font-black text-sm">
            TL
          </span>
          <span>
            <span className="block text-[13px] font-bold tracking-tight text-white leading-tight">
              TradeLedger AI
            </span>
            <span className="block text-[10px] text-[var(--muted)] tracking-wide">
              JOURNAL · P&L · MT5
            </span>
          </span>
        </Link>

        <nav className="flex-1 space-y-1">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${active ? "nav-link-active" : ""}`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 rounded-xl border border-[var(--border)] bg-white/[0.03] p-3">
          <div className="flex items-center gap-2">
            <span className="grid place-items-center w-7 h-7 rounded-full bg-gradient-to-br from-[#6366f1] to-[#22d3ee] text-[#04070f] text-[10px] font-bold">
              {initials || "T"}
            </span>
            <div className="min-w-0">
              <div className="text-[11.5px] font-semibold text-white truncate">{user.name}</div>
              <div className="text-[10px] text-[var(--muted)] truncate">{user.email}</div>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="chip chip-brand capitalize">{user.stage}</span>
            <button onClick={logout} disabled={busy} className="text-[10px] text-[var(--muted)] hover:text-white">
              {busy ? "…" : "Log out"}
            </button>
          </div>
        </div>
      </aside>

      <div className="md:pl-[236px]">
        <header className="md:hidden sticky top-0 z-30 border-b border-[var(--border)] bg-[rgba(5,7,13,0.9)] backdrop-blur-xl">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/dashboard" className="flex items-center gap-2">
              <span className="grid place-items-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#6366f1] to-[#22d3ee] text-[#04070f] font-black text-xs">
                TL
              </span>
              <span className="text-[13px] font-bold text-white">TradeLedger AI</span>
            </Link>
            <button onClick={logout} className="text-[11px] text-[var(--muted)]">
              Log out
            </button>
          </div>
          <div className="flex gap-1 overflow-x-auto scroll-thin px-3 pb-2">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link whitespace-nowrap text-[12px] ${active ? "nav-link-active" : ""}`}
                >
                  <Icon name={item.icon} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </header>

        <main className="px-4 md:px-7 py-6 max-w-[1400px] mx-auto">{children}</main>
      </div>
    </div>
  );
}

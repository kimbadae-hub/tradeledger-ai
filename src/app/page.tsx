import Link from "next/link";
import InstallAppCard from "@/components/InstallAppCard";
import { getCurrentUser } from "@/lib/auth";
import { marketOverview } from "@/lib/market";
import { EquityCurve } from "@/components/charts";
import type { EquityPoint } from "@/lib/stats";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: "📓",
    title: "Journal every trade",
    body: "Instrument, lot size, entry, stop, target, fees, emotion and confidence. P&L and R-multiples are computed with contract-aware maths for FX, metals, indices and crypto.",
  },
  {
    icon: "🤖",
    title: "AI trade documentation",
    body: "Type “long 0.5 lots gold at 2338, stopped at 2332, closed 2352” and the coach parses it into a structured, priced trade record.",
  },
  {
    icon: "🔗",
    title: "MetaTrader 5 bridge",
    body: "Connect your MT5 account with an investor password and stream closed positions into the journal automatically — no manual typing.",
  },
  {
    icon: "📈",
    title: "Live market charts",
    body: "5-minute candles for gold, FX majors, indices and crypto with a live watchlist, refreshed from the market feed.",
  },
  {
    icon: "🔔",
    title: "Daily price alerts",
    body: "Arm above/below levels on any instrument. Alerts are re-checked against live price and stored with the exact trigger price and time.",
  },
  {
    icon: "🎯",
    title: "Beginner → Pro stages",
    body: "Progression is earned: trade count, rule count, win rate and profit factor decide when you level up.",
  },
];

const DEMO_CURVE: EquityPoint[] = [
  { date: "W1", equity: 10000, pnl: 0 },
  { date: "W2", equity: 10420, pnl: 420 },
  { date: "W3", equity: 10180, pnl: -240 },
  { date: "W4", equity: 10890, pnl: 710 },
  { date: "W5", equity: 11240, pnl: 350 },
  { date: "W6", equity: 11020, pnl: -220 },
  { date: "W7", equity: 11760, pnl: 740 },
  { date: "W8", equity: 12380, pnl: 620 },
  { date: "W9", equity: 12140, pnl: -240 },
  { date: "W10", equity: 12980, pnl: 840 },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  let quotes: Awaited<ReturnType<typeof marketOverview>> = [];
  try {
    quotes = await marketOverview();
  } catch {
    quotes = [];
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[rgba(5,7,13,0.75)] backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#6366f1] to-[#22d3ee] text-[#04070f] font-black text-sm">
              TL
            </span>
            <span className="text-[14px] font-bold tracking-tight">TradeLedger AI</span>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <Link href="/dashboard" className="btn btn-primary">
                Open dashboard →
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-sm">
                  Sign in
                </Link>
                <Link href="/signup" className="btn btn-primary btn-sm">
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-5 pt-14 pb-10 grid lg:grid-cols-[1.05fr_0.95fr] gap-10 items-center">
        <div>
          <span className="chip chip-brand mb-4">Free forever · no card required</span>
          <h1 className="text-[34px] sm:text-[46px] leading-[1.05] font-black tracking-tight">
            Track your trading journey,
            <span className="bg-gradient-to-r from-[#818cf8] via-[#22d3ee] to-[#34d399] bg-clip-text text-transparent">
              {" "}
              P&amp;L, wins and losses
            </span>{" "}
            in one journal.
          </h1>
          <p className="mt-4 text-[14.5px] leading-relaxed text-[var(--muted)] max-w-xl">
            TradeLedger AI turns every position into structured data: instrument, lot size, entry,
            stop, target, R-multiple and the rules you followed. Link MetaTrader 5, follow live
            markets, arm daily price alerts and let the AI coach document your trades for you.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={user ? "/dashboard" : "/signup"} className="btn btn-primary">
              {user ? "Go to dashboard" : "Create free account"}
            </Link>
            <Link href="/charts" className="btn">
              See live charts
            </Link>
            <a href="/guides/traderledger-guide.mp4" target="_blank" rel="noreferrer" className="btn">
              🎬 Watch 2-min guide
            </a>
            <Link href="#install-app" className="btn btn-sm sm:text-xs">
              📱 Get the app (Android &amp; iPhone)
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-3 max-w-md">
            {[
              { k: "25+", v: "Instruments" },
              { k: "AI", v: "Trade parser" },
              { k: "MT5", v: "Auto sync" },
            ].map((s) => (
              <div key={s.k} className="card px-3 py-2.5">
                <div className="mono text-[15px] font-bold text-white">{s.k}</div>
                <div className="text-[10.5px] text-[var(--muted)] uppercase tracking-wide">{s.v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-strong p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                Equity curve
              </div>
              <div className="mono text-[20px] font-bold text-[var(--up)]">+$2,980.00</div>
            </div>
            <span className="chip chip-up">+29.8%</span>
          </div>
          <EquityCurve points={DEMO_CURVE} height={190} />
          <div className="grid grid-cols-3 gap-2 mt-3">
            {[
              { l: "Win rate", v: "58.4%" },
              { l: "Profit factor", v: "1.92" },
              { l: "Avg R", v: "+0.61R" },
            ].map((s) => (
              <div key={s.l} className="rounded-lg bg-white/[0.04] px-2.5 py-2">
                <div className="text-[9.5px] uppercase tracking-wide text-[var(--muted)]">{s.l}</div>
                <div className="mono text-[13px] font-semibold">{s.v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {quotes.length ? (
        <section className="border-y border-[var(--border)] bg-white/[0.02]">
          <div className="max-w-6xl mx-auto px-5 py-3 flex items-center gap-5 overflow-x-auto scroll-thin">
            <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] shrink-0">
              <span className="live-dot" /> Live market
            </span>
            {quotes.map((q) => (
              <div key={q.symbol} className="flex items-center gap-2 shrink-0">
                <span className="text-[11.5px] font-semibold text-white/85">{q.symbol}</span>
                <span className="mono text-[11.5px] text-[var(--muted)]">
                  {q.price.toLocaleString("en-US", { maximumFractionDigits: q.price > 100 ? 2 : 4 })}
                </span>
                <span
                  className={`mono text-[10.5px] font-semibold ${
                    q.changePct >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"
                  }`}
                >
                  {q.changePct >= 0 ? "+" : ""}
                  {q.changePct.toFixed(2)}%
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="max-w-6xl mx-auto px-5 py-14">
        <h2 className="text-[22px] font-bold tracking-tight">Everything a serious journal needs</h2>
        <p className="text-[13px] text-[var(--muted)] mt-1 max-w-2xl">
          Built for traders who want to know exactly where the money is made and where it leaks.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-4">
              <div className="text-[18px]">{f.icon}</div>
              <div className="text-[13.5px] font-semibold mt-2">{f.title}</div>
              <p className="text-[12px] text-[var(--muted)] mt-1.5 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="video-guide" className="max-w-4xl mx-auto px-5 pb-8">
        <div className="card-strong p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#22d3ee] font-bold">
                Video walkthrough · 1 min 48 sec
              </div>
              <h2 className="text-[18px] font-bold text-white mt-0.5">How to use Traderledger</h2>
            </div>
            <span className="chip chip-up">🤖 Android &amp; 🍎 iPhone</span>
          </div>
          <video
            controls
            playsInline
            preload="metadata"
            poster="/guides/traderledger-guide-thumbnail.jpg"
            className="w-full rounded-xl bg-black overflow-hidden"
            style={{ aspectRatio: "16/9" }}
          >
            <source src="/guides/traderledger-guide.mp4" type="video/mp4" />
            Your browser does not support HTML video.
          </video>
          <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
            <p className="text-[11px] text-[var(--muted)]">
              Sign up → log trades → AI coach → live charts → alerts → install on your phone.
            </p>
            <a href="/guides/traderledger-guide.mp4" download className="btn btn-sm">
              ⬇ Download video
            </a>
          </div>
        </div>
      </section>

      <section id="install-app" className="max-w-6xl mx-auto px-5 pb-6">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="card p-4">
            <div className="text-[13px] font-semibold text-white flex items-center gap-2">
              🤖 Android users — free install today
            </div>
            <p className="text-[11.5px] text-[var(--muted)] mt-1.5 leading-relaxed">
              Works on every Android phone with Chrome. Open this site, tap <strong className="text-white">⋮ menu → Install app</strong> (or
              use the button on the right), and Traderledger lands on your home screen and app drawer with its own icon!
            </p>
          </div>
          <div className="card p-4">
            <div className="text-[13px] font-semibold text-white flex items-center gap-2">
              🍎 iPhone users — free install today
            </div>
            <p className="text-[11.5px] text-[var(--muted)] mt-1.5 leading-relaxed">
              Open this site in <strong className="text-white">Safari</strong>, tap <strong className="text-white">Share</strong> (square with arrow up) →{" "}
              <strong className="text-white">Add to Home Screen</strong>. Works full screen with zero App Store download needed.
            </p>
          </div>
        </div>
        <div className="[&>div]:mt-3">
          <InstallAppCard />
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 pb-16">
        <div className="card-strong p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-[18px] font-bold">Start your journal in 30 seconds</h3>
            <p className="text-[12.5px] text-[var(--muted)] mt-1">
              Free email account, demo trades pre-loaded so you can explore every screen.
            </p>
          </div>
          <Link href={user ? "/dashboard" : "/signup"} className="btn btn-primary">
            {user ? "Open dashboard" : "Create free account"}
          </Link>
        </div>
        <p className="text-[11px] text-[var(--muted)] mt-6 text-center">
          TradeLedger AI is a journaling and analytics tool. It does not place orders and is not
          financial advice. Market data may be delayed or simulated.
          {" · "}
          <Link href="/privacy" className="text-[#a5b4fc] hover:underline">
            Privacy Policy
          </Link>
        </p>
      </section>
    </div>
  );
}

import AppShell from "@/components/AppShell";
import AccountDangerZone from "@/components/AccountDangerZone";
import InstallAppCard from "@/components/InstallAppCard";
import Mt5Panel from "@/components/Mt5Panel";
import Link from "next/link";
import { Card, SectionHeader, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { computeStats } from "@/lib/stats";
import { computeStageProgress } from "@/lib/stages";
import { STAGES } from "@/lib/stages";
import { db } from "@/db";
import { rules, trades } from "@/db/schema";
import { eq } from "drizzle-orm";
import { money, num } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const [userTrades, userRules] = await Promise.all([
    db.select().from(trades).where(eq(trades.userId, user.id)),
    db.select().from(rules).where(eq(rules.userId, user.id)),
  ]);
  const stats = computeStats(userTrades, userRules, user.accountBalance);
  const stage = computeStageProgress(stats, userRules.length);

  return (
    <AppShell user={{ name: user.name, email: user.email, stage: user.stage }}>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">MT5 bridge &amp; settings</h1>
        <p className="text-[12.5px] text-[var(--muted)] mt-1">
          Link MetaTrader 5 for automatic trade imports, and tune the account settings that drive your
          analytics.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-4">
        <StatCard label="Account equity" value={money(stats.equity, user.currency)} tone="brand" hint={`Start ${money(user.accountBalance, user.currency)}`} />
        <StatCard label="Net P&L" value={`${stats.netPnl >= 0 ? "+" : ""}${money(stats.netPnl, user.currency)}`} tone={stats.netPnl >= 0 ? "up" : "down"} />
        <StatCard label="Current stage" value={stage.stage.label} hint={`${stage.progress}% to next`} />
        <StatCard label="MT5 status" value={user.mt5Status} tone={user.mt5Status === "connected" ? "up" : "neutral"} hint={user.mt5Login ? `Login ${user.mt5Login}` : "Not linked"} />
      </div>

      <Mt5Panel
        account={{
          name: user.name,
          email: user.email,
          accountBalance: user.accountBalance,
          riskPerTrade: user.riskPerTrade,
          currency: user.currency,
          timezone: user.timezone,
          mt5Login: user.mt5Login,
          mt5Server: user.mt5Server,
          mt5Status: user.mt5Status,
          mt5LastSyncAt: user.mt5LastSyncAt ? new Date(user.mt5LastSyncAt).toISOString() : null,
          bridgeToken: user.bridgeToken,
        }}
      />

      <Card className="p-4 mt-3">
        <SectionHeader
          title="Stage ladder"
          subtitle="Progression is earned from real journal data — not from time served"
        />
        <div className="grid sm:grid-cols-3 gap-2.5">
          {STAGES.map((s) => {
            const active = s.key === stage.stage.key;
            const done =
              STAGES.findIndex((x) => x.key === s.key) < STAGES.findIndex((x) => x.key === stage.stage.key);
            return (
              <div
                key={s.key}
                className={`rounded-xl border p-3 ${
                  active
                    ? "border-[rgba(99,102,241,0.6)] bg-[rgba(99,102,241,0.12)]"
                    : "border-[var(--border)] bg-white/[0.02]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-white">{s.label}</span>
                  <span className={`chip ${active ? "chip-brand" : done ? "chip-up" : ""}`}>
                    {active ? "current" : done ? "cleared" : `${s.minTrades}+ trades`}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--muted)] mt-1">{s.tagline}</p>
                <ul className="mt-2 space-y-1">
                  {s.focus.map((f) => (
                    <li key={f} className="text-[10.5px] text-[var(--muted)] flex gap-1.5">
                      <span className="text-[#818cf8]">•</span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <div className="text-[11px] text-[var(--muted)] mt-3">
          Journal stats: {stats.closedTrades} closed trades · win rate {num(stats.winRate, 1)}% · profit
          factor {stats.profitFactor === null ? "—" : num(stats.profitFactor, 2)}
        </div>
      </Card>

      <InstallAppCard />

      <div className="text-[11.5px] text-[var(--muted)] mt-4 flex flex-wrap items-center gap-3">
        <Link href="/privacy" className="text-[#a5b4fc] hover:underline">
          Privacy Policy
        </Link>
        <span>·</span>
        <span>Traderledger is a journaling tool and does not provide investment advice.</span>
      </div>

      <AccountDangerZone />
    </AppShell>
  );
}

import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { alerts, rules, trades } from "@/db/schema";
import AppShell from "@/components/AppShell";
import TradeForm from "@/components/TradeForm";
import { BarList, EquityCurve, PnlCalendar, Sparkline } from "@/components/charts";
import { Card, Pill, Progress, SectionHeader, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { computeStats } from "@/lib/stats";
import { computeStageProgress, syncStage } from "@/lib/stages";
import { marketOverview } from "@/lib/market";
import { previewAlerts } from "@/lib/alerts";
import { dateTime, money, num, pct, shortDate, signedMoney } from "@/lib/format";
import { INSTRUMENT_MAP } from "@/lib/instruments";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();

  const [userTrades, userRules, userAlerts] = await Promise.all([
    db.select().from(trades).where(eq(trades.userId, user.id)).orderBy(desc(trades.openedAt)).limit(500),
    db.select().from(rules).where(eq(rules.userId, user.id)),
    db.select().from(alerts).where(eq(alerts.userId, user.id)).orderBy(desc(alerts.createdAt)),
  ]);

  const stats = computeStats(userTrades, userRules, user.accountBalance);
  const stage = computeStageProgress(stats, userRules.length);
  if (stage.stage.key !== user.stage) void syncStage(user.id, stage.stage.key);
  const recent = userTrades.slice(0, 7);

  let quotes: Awaited<ReturnType<typeof marketOverview>> = [];
  let alertPreview: Awaited<ReturnType<typeof previewAlerts>> = [];
  try {
    [quotes, alertPreview] = await Promise.all([marketOverview(), previewAlerts(user.id)]);
  } catch {
    quotes = [];
  }

  const activeAlerts = userAlerts.filter((a) => a.isActive);
  const triggeredAlerts = userAlerts.filter((a) => a.triggeredAt);
  const pf =
    stats.profitFactor === null ? "—" : stats.profitFactor === Infinity ? "∞" : num(stats.profitFactor, 2);

  return (
    <AppShell user={{ name: user.name, email: user.email, stage: stage.stage.key }}>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[22px] font-bold tracking-tight">
              {new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening"},{" "}
              {user.name.split(" ")[0]}
            </h1>
            <Pill tone="brand">{stage.stage.label}</Pill>
          </div>
          <p className="text-[12.5px] text-[var(--muted)] mt-1">
            {stats.closedTrades} closed trades · {stats.openTrades} open · equity{" "}
            <span className="mono text-white">{money(stats.equity, user.currency)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/ai" className="btn">
            ✨ Ask the AI coach
          </Link>
          <Link href="/charts" className="btn">
            📈 Live charts
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 mb-4">
        <StatCard
          label="Net P&L"
          value={signedMoney(stats.netPnl, user.currency)}
          tone={stats.netPnl >= 0 ? "up" : "down"}
          hint={`${stats.closedTrades} closed trades`}
        />
        <StatCard
          label="Win rate"
          value={`${num(stats.winRate, 1)}%`}
          tone={stats.winRate >= 50 ? "up" : "down"}
          hint={`${stats.wins}W / ${stats.losses}L`}
        />
        <StatCard label="Profit factor" value={pf} tone="brand" hint={`Expectancy ${money(stats.expectancy, user.currency)}`} />
        <StatCard
          label="Avg R multiple"
          value={stats.avgR === null ? "—" : `${num(stats.avgR, 2)}R`}
          tone={(stats.avgR ?? 0) >= 0 ? "up" : "down"}
          hint={`Best streak ${stats.bestStreak}W`}
        />
        <StatCard
          label="Max drawdown"
          value={money(stats.maxDrawdown, user.currency)}
          tone="down"
          hint={`${num(stats.maxDrawdownPct, 1)}% of peak`}
        />
        <StatCard
          label="Rule adherence"
          value={`${num(stats.overallAdherence, 0)}%`}
          tone={stats.overallAdherence >= 70 ? "up" : "neutral"}
          hint={`${userRules.length} rules defined`}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-3 mb-3">
        <Card className="p-4 lg:col-span-2">
          <SectionHeader
            title="Equity curve"
            subtitle={`Starting balance ${money(user.accountBalance, user.currency)} · current ${money(stats.equity, user.currency)}`}
            action={
              <div className="flex items-center gap-2">
                <Pill tone={stats.netPnl >= 0 ? "up" : "down"}>{pct(stats.netPnl > 0 ? (stats.netPnl / Math.max(1, user.accountBalance)) * 100 : (stats.netPnl / Math.max(1, user.accountBalance)) * 100)}</Pill>
              </div>
            }
          />
          <EquityCurve points={stats.equityCurve} currency={user.currency} height={230} />
        </Card>

        <Card className="p-4">
          <SectionHeader title="Stage progression" subtitle={stage.stage.tagline} />
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12px] font-semibold text-white">{stage.stage.label}</span>
            <span className="mono text-[11px] text-[var(--muted)]">
              {stage.next ? `→ ${stage.next.label}` : "Top stage reached"}
            </span>
          </div>
          <Progress value={stage.progress} tone={stage.progress >= 100 ? "up" : "brand"} />
          <div className="text-[10.5px] text-[var(--muted)] mt-1.5">{stage.progress}% to next stage</div>
          <div className="mt-3 space-y-1.5">
            {(stage.requirements.length ? stage.requirements : []).map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className={r.met ? "text-[var(--up)]" : "text-[var(--muted)]"}>
                  {r.met ? "✓" : "○"} {r.label}
                </span>
                <span className="mono text-[10.5px] text-[var(--muted)]">{r.detail}</span>
              </div>
            ))}
            {!stage.requirements.length ? (
              <div className="text-[11.5px] text-[var(--up)]">
                ✓ All pro requirements met — keep the equity curve clean.
              </div>
            ) : null}
          </div>
          <div className="mt-3 pt-3 border-t border-[var(--border)]">
            <div className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-semibold mb-1.5">
              {stage.stage.label} focus
            </div>
            <ul className="space-y-1">
              {stage.stage.focus.slice(0, 3).map((f) => (
                <li key={f} className="text-[11px] text-[var(--muted)] flex gap-1.5">
                  <span className="text-[#818cf8]">•</span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-3 mb-3">
        <Card className="p-4 lg:col-span-2">
          <SectionHeader
            title="Recent trades"
            subtitle="Every position with instrument, lot size and realised P&L"
            action={
              <Link href="/trades" className="btn btn-sm">
                Open journal →
              </Link>
            }
          />
          <div className="table-wrap -mx-1">
            <table className="grid">
              <thead>
                <tr>
                  <th>Instrument</th>
                  <th>Side</th>
                  <th className="text-right">Lots</th>
                  <th className="text-right">Entry</th>
                  <th className="text-right">Exit</th>
                  <th className="text-right">R</th>
                  <th className="text-right">P&L</th>
                  <th className="text-right">Closed</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link href={`/trades/${t.id}`} className="font-semibold text-white hover:text-[#a5b4fc]">
                        {t.instrument}
                      </Link>
                      <div className="text-[10px] text-[var(--muted)]">{t.strategy ?? t.source}</div>
                    </td>
                    <td>
                      <span className={t.direction === "long" ? "text-[var(--up)]" : "text-[var(--down)]"}>
                        {t.direction === "long" ? "▲" : "▼"} {t.direction}
                      </span>
                    </td>
                    <td className="text-right mono">{num(t.lotSize, 2)}</td>
                    <td className="text-right mono">{num(t.entryPrice, INSTRUMENT_MAP[t.instrument]?.digits ?? 2)}</td>
                    <td className="text-right mono">{t.exitPrice ? num(t.exitPrice, INSTRUMENT_MAP[t.instrument]?.digits ?? 2) : "—"}</td>
                    <td className={`text-right mono ${(t.rMultiple ?? 0) >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
                      {t.rMultiple === null ? "—" : `${num(t.rMultiple, 2)}R`}
                    </td>
                    <td className={`text-right mono font-semibold ${t.pnl >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
                      {signedMoney(t.pnl, user.currency)}
                    </td>
                    <td className="text-right text-[11px] text-[var(--muted)]">{shortDate(t.closedAt ?? t.openedAt)}</td>
                  </tr>
                ))}
                {!recent.length ? (
                  <tr>
                    <td colSpan={8} className="text-center text-[var(--muted)] py-6 text-xs">
                      No trades yet — log your first one below.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <SectionHeader
              title="Price alerts"
              subtitle={`${activeAlerts.length} armed · ${triggeredAlerts.length} triggered`}
              action={
                <Link href="/alerts" className="btn btn-sm">
                  Manage
                </Link>
              }
            />
            <div className="space-y-2">
              {alertPreview.slice(0, 4).map((a) => (
                <div key={a.alert.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-white">
                      {a.alert.instrument}{" "}
                      <span className="text-[10px] text-[var(--muted)] font-normal">
                        {a.alert.condition === "above" ? "≥" : "≤"} {a.alert.targetPrice}
                      </span>
                    </div>
                    <div className="text-[10px] text-[var(--muted)] truncate">
                      live {a.price} · {a.distancePct > 0 ? "+" : ""}
                      {num(a.distancePct, 2)}% away
                    </div>
                  </div>
                  {a.triggered ? <Pill tone="up">hit</Pill> : <span className="live-dot" />}
                </div>
              ))}
              {!alertPreview.length ? (
                <div className="text-[11.5px] text-[var(--muted)]">
                  No armed alerts.{" "}
                  <Link href="/alerts" className="text-[#a5b4fc]">
                    Create one →
                  </Link>
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="p-4">
            <SectionHeader title="Market pulse" subtitle="Live 5m feed" />
            <div className="space-y-2">
              {quotes.slice(0, 5).map((q) => (
                <div key={q.symbol} className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11.5px] font-semibold text-white">{q.symbol}</div>
                    <div className="mono text-[10px] text-[var(--muted)]">
                      {q.price.toLocaleString("en-US", { maximumFractionDigits: q.price > 100 ? 2 : 4 })}
                    </div>
                  </div>
                  <Sparkline candles={q.candles.slice(-30)} positive={q.changePct >= 0} width={78} height={24} />
                  <span className={`mono text-[10.5px] font-semibold ${q.changePct >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
                    {q.changePct >= 0 ? "+" : ""}
                    {q.changePct.toFixed(2)}%
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-3 mb-3">
        <Card className="p-4 lg:col-span-1">
          <SectionHeader title="Trading journey" subtitle="Daily P&L — last 10 weeks" />
          <PnlCalendar daily={stats.dailyPnl} currency={user.currency} />
          <div className="grid grid-cols-2 gap-2 mt-3">
            <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
              <div className="text-[9.5px] uppercase tracking-wide text-[var(--muted)]">Best day</div>
              <div className="mono text-[12px] font-semibold text-[var(--up)]">
                {stats.bestDay ? `${stats.bestDay.pnl >= 0 ? "+" : ""}${money(stats.bestDay.pnl, user.currency)}` : "—"}
              </div>
            </div>
            <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
              <div className="text-[9.5px] uppercase tracking-wide text-[var(--muted)]">Worst day</div>
              <div className="mono text-[12px] font-semibold text-[var(--down)]">
                {stats.worstDay ? money(stats.worstDay.pnl, user.currency) : "—"}
              </div>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <SectionHeader title="Instrument edge" subtitle="Net P&L per instrument" />
          <BarList rows={stats.byInstrument.slice(0, 7)} currency={user.currency} />
        </Card>
        <Card className="p-4">
          <SectionHeader title="Session performance" subtitle="When your edge shows up" />
          <BarList rows={stats.bySession} currency={user.currency} />
        </Card>
        <Card className="p-4">
          <SectionHeader title="Weekday P&L" subtitle="Consistency by day" />
          <BarList rows={stats.byWeekday} currency={user.currency} />
        </Card>
      </div>

      <Card className="p-4">
        <SectionHeader
          title="Quick log"
          subtitle="Journal a trade in seconds — P&L and R are calculated for you"
          action={<span className="chip chip-brand">{INSTRUMENT_MAP[recent[0]?.instrument ?? "XAUUSD"]?.name ?? "Any instrument"}</span>}
        />
        <TradeForm
          rules={userRules.map((r) => ({ id: r.id, title: r.title, category: r.category }))}
          accountBalance={stats.equity}
          riskPerTrade={user.riskPerTrade}
          collapsible
        />
      </Card>

      <p className="text-[10.5px] text-[var(--muted)] mt-4">
        Last journal update {recent[0] ? dateTime(recent[0].closedAt ?? recent[0].openedAt) : "—"} · market data may be
        delayed or simulated.
      </p>
    </AppShell>
  );
}

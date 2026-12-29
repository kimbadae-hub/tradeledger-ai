import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { rules, trades } from "@/db/schema";
import AppShell from "@/components/AppShell";
import TradeForm from "@/components/TradeForm";
import TradeTable, { type TradeRow } from "@/components/TradeTable";
import { Card, SectionHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { computeStats } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function TradesPage() {
  const user = await requireUser();
  const [userTrades, userRules] = await Promise.all([
    db.select().from(trades).where(eq(trades.userId, user.id)).orderBy(desc(trades.openedAt)).limit(500),
    db.select().from(rules).where(eq(rules.userId, user.id)),
  ]);
  const stats = computeStats(userTrades, userRules, user.accountBalance);

  const rows: TradeRow[] = userTrades.map((t) => ({
    id: t.id,
    instrument: t.instrument,
    direction: t.direction,
    lotSize: t.lotSize,
    entryPrice: t.entryPrice,
    exitPrice: t.exitPrice,
    stopLoss: t.stopLoss,
    takeProfit: t.takeProfit,
    pnl: t.pnl,
    rMultiple: t.rMultiple,
    status: t.status,
    openedAt: new Date(t.openedAt).toISOString(),
    closedAt: t.closedAt ? new Date(t.closedAt).toISOString() : null,
    strategy: t.strategy,
    emotion: t.emotion,
    confidence: t.confidence,
    notes: t.notes,
    tags: t.tags ?? [],
    source: t.source,
    ticket: t.ticket,
  }));

  return (
    <AppShell user={{ name: user.name, email: user.email, stage: user.stage }}>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Trade journal</h1>
          <p className="text-[12.5px] text-[var(--muted)] mt-1">
            {stats.totalTrades} records · {stats.openTrades} open · {stats.closedTrades} closed · net{" "}
            <span className={`mono ${stats.netPnl >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
              {stats.netPnl >= 0 ? "+" : ""}
              {stats.netPnl.toFixed(2)} {user.currency}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip">Avg hold {stats.avgHoldMinutes ? `${Math.round(stats.avgHoldMinutes / 60)}h` : "—"}</span>
          <span className="chip">Total lots {stats.totalLots.toFixed(2)}</span>
          <a href="/api/trades/export" className="btn btn-sm">
            ⬇ Export CSV
          </a>
        </div>
      </div>

      <Card className="p-4 mb-3">
        <SectionHeader
          title="New trade"
          subtitle="Instrument, lot size, entry, stop, target — P&L is computed with contract specs"
        />
        <TradeForm
          rules={userRules.map((r) => ({ id: r.id, title: r.title, category: r.category }))}
          accountBalance={stats.equity}
          riskPerTrade={user.riskPerTrade}
        />
      </Card>

      <Card className="p-4">
        <SectionHeader title="All trades" subtitle="Filter, sort and drill into any position" />
        <TradeTable trades={rows} currency={user.currency} />
      </Card>
    </AppShell>
  );
}

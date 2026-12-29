import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { rules, trades } from "@/db/schema";
import AppShell from "@/components/AppShell";
import DeleteButton from "@/components/DeleteButton";
import TradeForm from "@/components/TradeForm";
import { Card, Pill, SectionHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { computePnl, INSTRUMENT_MAP } from "@/lib/instruments";
import { dateTime, money, num, signedMoney, toLocalInput } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TradeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const tradeId = Number(id);
  if (!Number.isFinite(tradeId)) notFound();

  const [trade] = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, tradeId), eq(trades.userId, user.id)))
    .limit(1);
  if (!trade) notFound();

  const userRules = await db.select().from(rules).where(eq(rules.userId, user.id));
  const inst = INSTRUMENT_MAP[trade.instrument];
  const digits = inst?.digits ?? 4;
  const breakdown = computePnl({
    instrument: trade.instrument,
    direction: trade.direction,
    lotSize: trade.lotSize,
    entryPrice: trade.entryPrice,
    exitPrice: trade.exitPrice,
    stopLoss: trade.stopLoss,
    commission: trade.commission,
    swap: trade.swap,
  });
  const holdMinutes = trade.closedAt
    ? Math.round((new Date(trade.closedAt).getTime() - new Date(trade.openedAt).getTime()) / 60000)
    : null;

  const ladder = [
    { label: "Stop", value: trade.stopLoss, tone: "down" as const },
    { label: "Entry", value: trade.entryPrice, tone: "neutral" as const },
    { label: "Target", value: trade.takeProfit, tone: "up" as const },
    { label: "Exit", value: trade.exitPrice, tone: "neutral" as const },
  ].filter((l) => l.value !== null);

  return (
    <AppShell user={{ name: user.name, email: user.email, stage: user.stage }}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <Link href="/trades" className="text-[11px] text-[var(--muted)] hover:text-white">
            ← Back to journal
          </Link>
          <h1 className="text-[22px] font-bold tracking-tight mt-1 flex items-center gap-2">
            {trade.instrument}
            <span className={trade.direction === "long" ? "text-[var(--up)]" : "text-[var(--down)]"}>
              {trade.direction === "long" ? "▲ Long" : "▼ Short"}
            </span>
            <Pill tone={trade.status === "open" ? "brand" : trade.pnl >= 0 ? "up" : "down"}>
              {trade.status === "open" ? "open" : trade.pnl >= 0 ? "win" : "loss"}
            </Pill>
            {trade.source === "mt5" ? <Pill tone="brand">MT5 #{trade.ticket}</Pill> : null}
          </h1>
          <p className="text-[12px] text-[var(--muted)] mt-1">
            {inst?.name ?? trade.instrument} · {num(trade.lotSize, 2)} lots · opened{" "}
            {dateTime(trade.openedAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`mono text-[20px] font-bold ${trade.pnl >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}
          >
            {trade.status === "open" ? "open" : signedMoney(trade.pnl, user.currency)}
          </span>
          <DeleteButton
            url={`/api/trades/${trade.id}`}
            label="Delete trade"
            confirmText="Delete this trade from your journal?"
            redirectTo="/trades"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-3 mb-3">
        <Card className="p-4 lg:col-span-2">
          <SectionHeader title="P&L breakdown" subtitle="Contract-aware calculation" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { l: "Gross P&L", v: money(breakdown.gross, user.currency), tone: breakdown.gross >= 0 },
              { l: "Commission", v: `-${money(trade.commission, user.currency)}`, tone: false },
              { l: "Swap / fees", v: `-${money(trade.swap, user.currency)}`, tone: false },
              {
                l: "Net P&L",
                v: signedMoney(trade.pnl, user.currency),
                tone: trade.pnl >= 0,
              },
              { l: "R multiple", v: trade.rMultiple === null ? "—" : `${num(trade.rMultiple, 2)}R`, tone: (trade.rMultiple ?? 0) >= 0 },
              { l: "Pips / points", v: num(breakdown.pips, 1), tone: breakdown.pips >= 0 },
              { l: "Risk at stop", v: breakdown.riskAmount === null ? "—" : money(breakdown.riskAmount, user.currency), tone: false },
              { l: "Planned R:R", v: breakdown.riskReward === null ? "—" : num(breakdown.riskReward, 2), tone: true },
            ].map((s) => (
              <div key={s.l} className="rounded-xl bg-white/[0.04] px-3 py-2.5">
                <div className="text-[9.5px] uppercase tracking-[0.1em] text-[var(--muted)]">{s.l}</div>
                <div
                  className={`mono text-[14px] font-semibold mt-0.5 ${
                    s.tone ? "text-[var(--up)]" : "text-white"
                  }`}
                >
                  {s.v}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <div className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-semibold mb-2">
              Price ladder
            </div>
            <div className="space-y-1.5">
              {ladder.map((l) => (
                <div key={l.label} className="flex items-center gap-2">
                  <span className="w-12 text-[10.5px] text-[var(--muted)]">{l.label}</span>
                  <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: "100%",
                        background:
                          l.tone === "up"
                            ? "linear-gradient(90deg,#059669,#34d399)"
                            : l.tone === "down"
                              ? "linear-gradient(90deg,#be123c,#fb7185)"
                              : "linear-gradient(90deg,#4f46e5,#818cf8)",
                        opacity: 0.85,
                      }}
                    />
                  </div>
                  <span className="mono w-24 text-right text-[11.5px]">{num(l.value, digits)}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <SectionHeader title="Trade context" />
          <dl className="space-y-2 text-[12px]">
            {[
              ["Instrument", `${trade.instrument} · ${inst?.assetClass ?? "forex"}`],
              ["Lot size", `${num(trade.lotSize, 2)} lots`],
              ["Opened", dateTime(trade.openedAt)],
              ["Closed", trade.closedAt ? dateTime(trade.closedAt) : "still open"],
              ["Hold time", holdMinutes === null ? "—" : holdMinutes > 60 ? `${num(holdMinutes / 60, 1)}h` : `${holdMinutes}m`],
              ["Strategy", trade.strategy ?? "—"],
              ["Emotion", trade.emotion ?? "—"],
              ["Confidence", trade.confidence ? `${trade.confidence}/5` : "—"],
              ["Source", trade.source],
              ["Ticket", trade.ticket ?? "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <dt className="text-[var(--muted)]">{k}</dt>
                <dd className="text-white text-right">{v}</dd>
              </div>
            ))}
          </dl>
          {trade.tags?.length ? (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {trade.tags.map((t) => (
                <span key={t} className="chip">
                  {t}
                </span>
              ))}
            </div>
          ) : null}
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-3 mb-3">
        <Card className="p-4 lg:col-span-2">
          <SectionHeader title="Journal notes" subtitle="What did you see, and what would you repeat?" />
          <p className="text-[12.5px] leading-relaxed text-white/85 whitespace-pre-wrap">
            {trade.notes ?? "No notes recorded for this trade."}
          </p>
        </Card>
        <Card className="p-4">
          <SectionHeader title="Rules followed" subtitle="Discipline audit for this trade" />
          <div className="flex flex-wrap gap-1.5">
            {userRules.map((r) => {
              const followed = (trade.ruleIds ?? []).includes(r.id);
              return (
                <span key={r.id} className={`chip ${followed ? "chip-up" : ""}`}>
                  {followed ? "✓" : "✗"} {r.title}
                </span>
              );
            })}
            {!userRules.length ? (
              <span className="text-[11.5px] text-[var(--muted)]">
                No rules defined yet — add them on the Rules page.
              </span>
            ) : null}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <SectionHeader title="Edit trade" subtitle="Update prices, notes or rule adherence" />
        <TradeForm
          tradeId={trade.id}
          rules={userRules.map((r) => ({ id: r.id, title: r.title, category: r.category }))}
          accountBalance={user.accountBalance}
          riskPerTrade={user.riskPerTrade}
          collapsible
          initial={{
            instrument: trade.instrument,
            direction: trade.direction,
            lotSize: String(trade.lotSize),
            entryPrice: String(trade.entryPrice),
            exitPrice: trade.exitPrice === null ? "" : String(trade.exitPrice),
            stopLoss: trade.stopLoss === null ? "" : String(trade.stopLoss),
            takeProfit: trade.takeProfit === null ? "" : String(trade.takeProfit),
            commission: String(trade.commission),
            swap: String(trade.swap),
            openedAt: toLocalInput(trade.openedAt),
            closedAt: trade.closedAt ? toLocalInput(trade.closedAt) : "",
            strategy: trade.strategy ?? "",
            emotion: trade.emotion ?? "",
            confidence: String(trade.confidence ?? 3),
            notes: trade.notes ?? "",
            tags: (trade.tags ?? []).join(", "),
            ruleIds: trade.ruleIds ?? [],
            status: trade.status,
          }}
        />
      </Card>
    </AppShell>
  );
}

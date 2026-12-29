import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { rules, trades } from "@/db/schema";
import AppShell from "@/components/AppShell";
import AiChat from "@/components/AiChat";
import { Card, SectionHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { QUICK_PROMPTS } from "@/lib/ai";
import { computeStats } from "@/lib/stats";
import { computeStageProgress } from "@/lib/stages";
import { money, num } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AiPage() {
  const user = await requireUser();
  const [userTrades, userRules] = await Promise.all([
    db.select().from(trades).where(eq(trades.userId, user.id)).orderBy(desc(trades.openedAt)).limit(400),
    db.select().from(rules).where(eq(rules.userId, user.id)),
  ]);
  const stats = computeStats(userTrades, userRules, user.accountBalance);
  const stage = computeStageProgress(stats, userRules.length);
  const engineAvailable = Boolean(process.env.OPENAI_API_KEY);

  return (
    <AppShell user={{ name: user.name, email: user.email, stage: user.stage }}>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">AI trading coach</h1>
        <p className="text-[12.5px] text-[var(--muted)] mt-1">
          Document trades in plain English, size positions from your risk rules, and get a data-backed
          review of your journal.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1fr_290px] gap-3">
        <AiChat quickPrompts={QUICK_PROMPTS} engineAvailable={engineAvailable} currency={user.currency} />

        <div className="space-y-3">
          <Card className="p-4">
            <SectionHeader title="Journal snapshot" subtitle="What the coach can see" />
            <div className="space-y-2 text-[12px]">
              {[
                ["Closed trades", String(stats.closedTrades)],
                ["Net P&L", `${stats.netPnl >= 0 ? "+" : ""}${money(stats.netPnl, user.currency)}`],
                ["Win rate", `${num(stats.winRate, 1)}%`],
                ["Profit factor", stats.profitFactor === null ? "—" : stats.profitFactor === Infinity ? "∞" : num(stats.profitFactor, 2)],
                ["Avg R", stats.avgR === null ? "—" : `${num(stats.avgR, 2)}R`],
                ["Max drawdown", money(stats.maxDrawdown, user.currency)],
                ["Rules", String(userRules.length)],
                ["Stage", stage.stage.label],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-[var(--muted)]">{k}</span>
                  <span className="mono text-white">{v}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <SectionHeader title="What it can do" />
            <ul className="space-y-2 text-[11.5px] text-[var(--muted)]">
              {[
                "Parse a trade from one sentence and price the P&L",
                "Compute the exact lot size for a risk % and stop distance",
                "Audit which rules you break most often",
                "Find your best and worst instrument, session and weekday",
                "Explain MT5 bridge setup and price alert workflow",
              ].map((t) => (
                <li key={t} className="flex gap-1.5">
                  <span className="text-[#818cf8]">→</span>
                  {t}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-4">
            <SectionHeader title="Example prompt" />
            <p className="text-[11.5px] text-[var(--muted)] leading-relaxed">
              &ldquo;Short 1 lot NAS100 entry 18420 stop 18480 closed 18310, pullback setup, high
              confidence&rdquo;
            </p>
            <p className="text-[11.5px] text-[var(--muted)] leading-relaxed mt-2">
              The coach extracts instrument, direction, size, entry, stop, exit, setup and confidence —
              then prices the R-multiple for you.
            </p>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { rules, trades } from "@/db/schema";
import AppShell from "@/components/AppShell";
import RulesManager, { type RuleItem } from "@/components/RulesManager";
import { Card, SectionHeader, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { computeStats } from "@/lib/stats";
import { num } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function RulesPage() {
  const user = await requireUser();
  const [userRules, userTrades] = await Promise.all([
    db.select().from(rules).where(eq(rules.userId, user.id)).orderBy(desc(rules.createdAt)),
    db.select().from(trades).where(eq(trades.userId, user.id)),
  ]);
  const stats = computeStats(userTrades, userRules, user.accountBalance);

  const items: RuleItem[] = userRules.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    description: r.description,
    isActive: r.isActive,
  }));

  const adherence: Record<number, { followed: number; total: number; pct: number }> = {};
  for (const rs of stats.ruleStats) {
    adherence[rs.rule.id] = {
      followed: rs.followed,
      total: rs.total,
      pct: rs.adherence,
    };
  }

  const worst = [...stats.ruleStats].filter((r) => r.total > 0).sort((a, b) => a.adherence - b.adherence)[0];

  return (
    <AppShell user={{ name: user.name, email: user.email, stage: user.stage }}>
      <div className="mb-5">
        <h1 className="text-[22px] font-bold tracking-tight">Trading rules</h1>
        <p className="text-[12.5px] text-[var(--muted)] mt-1">
          Write the rules, tag them on every trade, and let the data show you which ones you actually
          follow.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-4">
        <StatCard label="Rules defined" value={String(userRules.length)} hint={`${userRules.filter((r) => r.isActive).length} active`} />
        <StatCard
          label="Overall adherence"
          value={`${num(stats.overallAdherence, 0)}%`}
          tone={stats.overallAdherence >= 70 ? "up" : "down"}
          hint="Trades following ≥3 rules"
        />
        <StatCard
          label="Trades tagged"
          value={String(userTrades.filter((t) => (t.ruleIds ?? []).length > 0).length)}
          hint={`of ${userTrades.length} total`}
        />
        <StatCard
          label="Weakest rule"
          value={worst ? `${num(worst.adherence, 0)}%` : "—"}
          tone="down"
          hint={worst ? worst.rule.title : "Tag rules to see this"}
        />
      </div>

      <Card className="p-4 mb-3">
        <SectionHeader
          title="Rule adherence ledger"
          subtitle="Followed vs. total tagged trades per rule"
        />
        <div className="table-wrap">
          <table className="grid">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Category</th>
                <th className="text-right">Followed</th>
                <th className="text-right">Tagged</th>
                <th className="text-right">Adherence</th>
                <th className="text-right">P&L when followed</th>
              </tr>
            </thead>
            <tbody>
              {stats.ruleStats.map((rs) => (
                <tr key={rs.rule.id}>
                  <td className="font-medium text-white">{rs.rule.title}</td>
                  <td className="text-[var(--muted)]">{rs.rule.category}</td>
                  <td className="text-right mono">{rs.followed}</td>
                  <td className="text-right mono">{rs.total}</td>
                  <td className="text-right">
                    <span
                      className={`mono font-semibold ${
                        rs.adherence >= 70
                          ? "text-[var(--up)]"
                          : rs.adherence >= 40
                            ? "text-[var(--warn)]"
                            : "text-[var(--down)]"
                      }`}
                    >
                      {rs.total ? `${num(rs.adherence, 0)}%` : "—"}
                    </span>
                  </td>
                  <td className={`text-right mono ${rs.pnlWhenFollowed >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
                    {rs.pnlWhenFollowed >= 0 ? "+" : ""}
                    {rs.pnlWhenFollowed.toFixed(2)}
                  </td>
                </tr>
              ))}
              {!stats.ruleStats.length ? (
                <tr>
                  <td colSpan={6} className="text-center text-[var(--muted)] py-6 text-xs">
                    Add a rule to start tracking adherence.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      <RulesManager rules={items} adherence={adherence} />
    </AppShell>
  );
}

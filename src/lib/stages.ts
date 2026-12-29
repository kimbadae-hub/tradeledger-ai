import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { Stats } from "./stats";

export type StageKey = "beginner" | "advanced" | "pro";

/** Persist the derived stage so the sidebar badge stays in sync. */
export async function syncStage(userId: number, stageKey: string): Promise<void> {
  try {
    await db.update(users).set({ stage: stageKey }).where(eq(users.id, userId));
  } catch {
    /* non-critical */
  }
}

export type StageDef = {
  key: StageKey;
  label: string;
  tagline: string;
  focus: string[];
  minTrades: number;
};

export const STAGES: StageDef[] = [
  {
    key: "beginner",
    label: "Beginner",
    tagline: "Build the habit of journaling and survive the learning curve.",
    focus: [
      "Log every single trade with entry, stop and target",
      "Risk a maximum of 1% per trade",
      "No averaging down, no revenge trades",
      "Trade one instrument until you know its behaviour",
    ],
    minTrades: 0,
  },
  {
    key: "advanced",
    label: "Advanced",
    tagline: "Turn a positive expectancy into repeatable R-multiples.",
    focus: [
      "Only take A+ setups that match a written rule",
      "Track R-multiples, not just dollars",
      "Cut your two worst instruments by 50% size",
      "Review the journal weekly and update your rules",
    ],
    minTrades: 25,
  },
  {
    key: "pro",
    label: "Pro",
    tagline: "Scale with a documented edge and protect the equity curve.",
    focus: [
      "Scale size only after 20 trades at target risk",
      "Diversify across sessions and instruments",
      "Keep max drawdown under 10% of equity",
      "Journal post-trade reviews for every loss",
    ],
    minTrades: 100,
  },
];

export type Requirement = { label: string; met: boolean; detail: string };

export type StageProgress = {
  stage: StageDef;
  next: StageDef | null;
  progress: number;
  requirements: Requirement[];
  metCount: number;
};

export function computeStageProgress(stats: Stats, ruleCount: number): StageProgress {
  const current =
    stats.closedTrades >= 100 ? STAGES[2] : stats.closedTrades >= 25 ? STAGES[1] : STAGES[0];
  const next = current.key === "beginner" ? STAGES[1] : current.key === "advanced" ? STAGES[2] : null;

  const requirements: Requirement[] = [];
  if (next) {
    requirements.push({
      label: `${next.minTrades} closed trades`,
      met: stats.closedTrades >= next.minTrades,
      detail: `${stats.closedTrades}/${next.minTrades}`,
    });
    if (next.key === "advanced") {
      requirements.push({
        label: "At least 3 documented rules",
        met: ruleCount >= 3,
        detail: `${ruleCount}/3`,
      });
      requirements.push({
        label: "Profit factor above 1.0",
        met: (stats.profitFactor ?? 0) > 1,
        detail: stats.profitFactor === null ? "n/a" : stats.profitFactor.toFixed(2),
      });
    }
    if (next.key === "pro") {
      requirements.push({
        label: "Win rate of 45% or better",
        met: stats.winRate >= 45,
        detail: `${stats.winRate.toFixed(1)}%`,
      });
      requirements.push({
        label: "Profit factor of 1.3 or better",
        met: (stats.profitFactor ?? 0) >= 1.3,
        detail: stats.profitFactor === null ? "n/a" : stats.profitFactor.toFixed(2),
      });
    }
  }

  const metCount = requirements.filter((r) => r.met).length;
  const tradeProgress = next
    ? Math.min(100, (stats.closedTrades / next.minTrades) * 100)
    : 100;
  const progress = next
    ? Math.round(tradeProgress * 0.6 + (requirements.length ? (metCount / requirements.length) * 40 : 40))
    : 100;

  return { stage: current, next, progress, requirements, metCount };
}

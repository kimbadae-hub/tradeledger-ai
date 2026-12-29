import { eq } from "drizzle-orm";
import { db } from "@/db";
import { alerts, rules, trades } from "@/db/schema";
import { INSTRUMENT_MAP } from "./instruments";
import { computePnl } from "./instruments";

export const DEFAULT_RULES = [
  {
    title: "Risk 1% or less per trade",
    category: "risk",
    description: "Position size is calculated from the stop distance before entry — never the other way round.",
  },
  {
    title: "Stop loss placed before entry",
    category: "risk",
    description: "No trade is taken without a defined invalidation level on the platform.",
  },
  {
    title: "Max 2 losses per day, then stop",
    category: "discipline",
    description: "After two losing trades the terminal is closed for the session.",
  },
  {
    title: "Only trade my two A+ setups",
    category: "setup",
    description: "Breakout retest and trend pullback only. Everything else is a no-trade.",
  },
  {
    title: "No trades 15 min around news",
    category: "timing",
    description: "NFP, CPI, FOMC and central bank events are blackout windows.",
  },
];

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEMO_INSTRUMENTS = [
  "XAUUSD",
  "EURUSD",
  "NAS100",
  "GBPUSD",
  "BTCUSD",
  "US30",
  "USDJPY",
  "XAUUSD",
  "NAS100",
  "EURUSD",
  "ETHUSD",
  "SPX500",
  "GBPJPY",
  "XAUUSD",
];

const DEMO_STRATEGIES = ["Breakout", "Pullback", "Trend continuation", "Reversal", "Supply/Demand"];
const DEMO_EMOTIONS = ["Calm", "Confident", "FOMO", "Fear", "Revenge"];
const DEMO_NOTES = [
  "Clean break of the Asian range high, retested and held. Sized at 0.75% risk.",
  "Chased the move after the London open, entry was late. Should have waited for the retest.",
  "Textbook pullback into the 4H demand zone with a clear invalidation.",
  "News spike took the stop. Rule says no trades inside the blackout window.",
  "Partial at 1R, runner trailed behind structure. Good execution.",
  "Counter-trend attempt with no confirmation. Cut early at -0.4R.",
  "Held through the NY session, target hit exactly at the prior day high.",
];

export async function seedDemoData(userId: number): Promise<void> {
  const existingRules = await db.select().from(rules).where(eq(rules.userId, userId));
  let ruleRows = existingRules;
  if (!ruleRows.length) {
    ruleRows = await db
      .insert(rules)
      .values(DEFAULT_RULES.map((r) => ({ ...r, userId })))
      .returning();
  }

  const existingTrades = await db.select({ id: trades.id }).from(trades).where(eq(trades.userId, userId)).limit(1);
  if (existingTrades.length) return;

  const rand = mulberry32(987654321);
  const ruleIds = ruleRows.map((r) => r.id);
  const now = Date.now();
  const rows: Array<typeof trades.$inferInsert> = [];

  for (let i = 0; i < 38; i += 1) {
    const symbol = DEMO_INSTRUMENTS[i % DEMO_INSTRUMENTS.length];
    const inst = INSTRUMENT_MAP[symbol];
    const direction = rand() > 0.42 ? "long" : "short";
    const dir = direction === "long" ? 1 : -1;
    const lotSize = [0.2, 0.3, 0.5, 0.75, 1][Math.floor(rand() * 5)];
    const entry = inst.basePrice * (1 + (rand() - 0.5) * 0.03);
    const stopDistance = inst.basePrice * inst.volatility * (1.1 + rand() * 0.9);
    const stopLoss = entry - dir * stopDistance;
    const win = rand() < 0.56;
    const rMultiple = win ? 1.2 + rand() * 1.8 : -(0.35 + rand() * 0.65);
    const exit = entry + dir * stopDistance * rMultiple;
    const commission = lotSize * 7;
    const pnl = computePnl({
      instrument: symbol,
      direction,
      lotSize,
      entryPrice: entry,
      exitPrice: exit,
      stopLoss,
      commission,
    });
    const daysAgo = Math.floor((i / 38) * 62) + Math.floor(rand() * 2);
    const opened = new Date(now - daysAgo * 86400000);
    opened.setUTCHours(7 + Math.floor(rand() * 13), Math.floor(rand() * 60), 0, 0);
    const closed = new Date(opened.getTime() + (20 + Math.floor(rand() * 260)) * 60000);
    const followed = rand() > 0.24;
    rows.push({
      userId,
      ticket: `${5200000 + i * 137}`,
      instrument: symbol,
      assetClass: inst.assetClass,
      direction,
      lotSize,
      entryPrice: Number(entry.toFixed(inst.digits)),
      exitPrice: Number(exit.toFixed(inst.digits)),
      stopLoss: Number(stopLoss.toFixed(inst.digits)),
      takeProfit: Number((entry + dir * stopDistance * 2).toFixed(inst.digits)),
      commission,
      swap: 0,
      pnl: Math.round(pnl.net * 100) / 100,
      rMultiple: pnl.rMultiple,
      status: "closed",
      openedAt: opened,
      closedAt: closed,
      strategy: DEMO_STRATEGIES[Math.floor(rand() * DEMO_STRATEGIES.length)],
      setup: inst.name,
      emotion: DEMO_EMOTIONS[Math.floor(rand() * DEMO_EMOTIONS.length)],
      confidence: 2 + Math.floor(rand() * 4),
      notes: DEMO_NOTES[Math.floor(rand() * DEMO_NOTES.length)],
      tags: [inst.assetClass, direction === "long" ? "long" : "short"],
      ruleIds: followed ? ruleIds.slice(0, 3 + Math.floor(rand() * 2)) : ruleIds.slice(0, 1),
      source: "manual",
    });
  }

  await db.insert(trades).values(rows);

  const gold = INSTRUMENT_MAP.XAUUSD.basePrice;
  await db.insert(alerts).values([
    {
      userId,
      instrument: "XAUUSD",
      condition: "above",
      targetPrice: Number((gold * 1.012).toFixed(2)),
      note: "Gold breakout continuation level",
      isDaily: true,
    },
    {
      userId,
      instrument: "NAS100",
      condition: "below",
      targetPrice: Number((INSTRUMENT_MAP.NAS100.basePrice * 0.985).toFixed(1)),
      note: "Nasdaq pullback entry zone",
      isDaily: true,
    },
    {
      userId,
      instrument: "EURUSD",
      condition: "above",
      targetPrice: Number((INSTRUMENT_MAP.EURUSD.basePrice * 1.004).toFixed(5)),
      note: "EURUSD daily range high",
      isDaily: true,
    },
  ]);
}

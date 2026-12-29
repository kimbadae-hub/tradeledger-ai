import type { Rule, Trade } from "@/db/schema";
import { dayKey } from "./format";

export type EquityPoint = { date: string; equity: number; pnl: number };

export type Bucket = {
  key: string;
  trades: number;
  wins: number;
  losses: number;
  pnl: number;
  winRate: number;
  avgR: number | null;
};

export type RuleStat = {
  rule: Rule;
  followed: number;
  total: number;
  adherence: number;
  pnlWhenFollowed: number;
  pnlWhenBroken: number;
};

export type Stats = {
  totalTrades: number;
  closedTrades: number;
  openTrades: number;
  wins: number;
  losses: number;
  breakeven: number;
  winRate: number;
  grossProfit: number;
  grossLoss: number;
  netPnl: number;
  profitFactor: number | null;
  expectancy: number;
  avgWin: number;
  avgLoss: number;
  avgR: number | null;
  largestWin: number;
  largestLoss: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  currentStreak: number;
  bestStreak: number;
  worstStreak: number;
  totalLots: number;
  avgHoldMinutes: number | null;
  equity: number;
  equityCurve: EquityPoint[];
  byInstrument: Bucket[];
  byStrategy: Bucket[];
  byWeekday: Bucket[];
  bySession: Bucket[];
  dailyPnl: Record<string, number>;
  ruleStats: RuleStat[];
  overallAdherence: number;
  bestDay: { date: string; pnl: number } | null;
  worstDay: { date: string; pnl: number } | null;
  greenDays: number;
  redDays: number;
  openExposure: number;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function sessionOf(hourUtc: number): string {
  if (hourUtc >= 0 && hourUtc < 7) return "Asia";
  if (hourUtc >= 7 && hourUtc < 12) return "London";
  if (hourUtc >= 12 && hourUtc < 21) return "New York";
  return "Late";
}

function bucketize(
  items: Trade[],
  keyOf: (t: Trade) => string,
  order?: string[],
): Bucket[] {
  const map = new Map<string, Bucket>();
  for (const t of items) {
    const key = keyOf(t);
    if (!map.has(key)) {
      map.set(key, {
        key,
        trades: 0,
        wins: 0,
        losses: 0,
        pnl: 0,
        winRate: 0,
        avgR: null,
      });
    }
    const b = map.get(key)!;
    b.trades += 1;
    b.pnl += t.pnl;
    if (t.pnl > 0) b.wins += 1;
    else if (t.pnl < 0) b.losses += 1;
    const rs = t.rMultiple;
    if (rs !== null && rs !== undefined) {
      b.avgR = (b.avgR ?? 0) + rs;
    }
  }
  const list = [...map.values()].map((b) => ({
    ...b,
    winRate: b.trades ? (b.wins / b.trades) * 100 : 0,
    avgR: b.trades && b.avgR !== null ? b.avgR / b.trades : null,
  }));
  list.sort((a, b) => b.pnl - a.pnl);
  if (order) {
    list.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  }
  return list;
}

export function computeStats(
  allTrades: Trade[],
  allRules: Rule[],
  startingBalance: number,
): Stats {
  const closed = allTrades
    .filter((t) => t.status === "closed")
    .sort((a, b) => {
      const at = a.closedAt ? new Date(a.closedAt).getTime() : 0;
      const bt = b.closedAt ? new Date(b.closedAt).getTime() : 0;
      return at - bt;
    });
  const open = allTrades.filter((t) => t.status !== "closed");

  const wins = closed.filter((t) => t.pnl > 0);
  const losses = closed.filter((t) => t.pnl < 0);
  const breakeven = closed.filter((t) => t.pnl === 0);
  const grossProfit = wins.reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));
  const netPnl = closed.reduce((s, t) => s + t.pnl, 0);

  let equity = startingBalance;
  let peak = startingBalance;
  let maxDrawdown = 0;
  let maxDrawdownPct = 0;
  const equityCurve: EquityPoint[] = [
    { date: dayKey(new Date(closed[0]?.closedAt ?? Date.now())), equity, pnl: 0 },
  ];
  const dailyPnl: Record<string, number> = {};

  for (const t of closed) {
    equity += t.pnl;
    peak = Math.max(peak, equity);
    const dd = peak - equity;
    if (dd > maxDrawdown) {
      maxDrawdown = dd;
      maxDrawdownPct = peak > 0 ? (dd / peak) * 100 : 0;
    }
    const key = dayKey(t.closedAt ?? new Date());
    dailyPnl[key] = (dailyPnl[key] ?? 0) + t.pnl;
    equityCurve.push({ date: key, equity, pnl: t.pnl });
  }

  let currentStreak = 0;
  for (let i = closed.length - 1; i >= 0; i -= 1) {
    const p = closed[i].pnl;
    if (p === 0) break;
    if (i === closed.length - 1) currentStreak = p > 0 ? 1 : -1;
    else if ((p > 0 && currentStreak > 0) || (p < 0 && currentStreak < 0)) {
      currentStreak += p > 0 ? 1 : -1;
    } else break;
  }

  let bestStreak = 0;
  let worstStreak = 0;
  let run = 0;
  for (const t of closed) {
    if (t.pnl > 0) {
      run = run > 0 ? run + 1 : 1;
      bestStreak = Math.max(bestStreak, run);
    } else if (t.pnl < 0) {
      run = run < 0 ? run - 1 : -1;
      worstStreak = Math.min(worstStreak, run);
    } else {
      run = 0;
    }
  }

  const holds = closed
    .filter((t) => t.closedAt)
    .map(
      (t) =>
        (new Date(t.closedAt as Date).getTime() - new Date(t.openedAt).getTime()) / 60000,
    )
    .filter((m) => m > 0);

  const rs = closed.map((t) => t.rMultiple).filter((r): r is number => r !== null && r !== undefined);

  const ruleStats: RuleStat[] = allRules.map((rule) => {
    const relevant = closed.filter((t) => (t.ruleIds ?? []).includes(rule.id));
    const followed = relevant.filter((t) => (t.ruleIds ?? []).includes(rule.id)).length;
    const total = closed.filter((t) => t.ruleIds !== null).length;
    return {
      rule,
      followed,
      total,
      adherence: total ? (followed / total) * 100 : 0,
      pnlWhenFollowed: relevant.reduce((s, t) => s + t.pnl, 0),
      pnlWhenBroken: 0,
    };
  });

  const taggedTrades = closed.filter((t) => (t.ruleIds ?? []).length > 0);
  const overallAdherence = taggedTrades.length
    ? (taggedTrades.filter((t) => (t.ruleIds ?? []).length >= Math.min(3, allRules.length)).length /
        taggedTrades.length) *
      100
    : 0;

  const dayEntries = Object.entries(dailyPnl);
  const bestDayEntry = dayEntries.sort((a, b) => b[1] - a[1])[0];
  const worstDayEntry = [...dayEntries].sort((a, b) => a[1] - b[1])[0];

  const openExposure = open.reduce(
    (s, t) => s + Math.abs(t.entryPrice * t.lotSize * (t.instrument.includes("USD") ? 1 : 1)),
    0,
  );

  return {
    totalTrades: allTrades.length,
    closedTrades: closed.length,
    openTrades: open.length,
    wins: wins.length,
    losses: losses.length,
    breakeven: breakeven.length,
    winRate: closed.length ? (wins.length / closed.length) * 100 : 0,
    grossProfit,
    grossLoss,
    netPnl,
    profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : null,
    expectancy: closed.length ? netPnl / closed.length : 0,
    avgWin: wins.length ? grossProfit / wins.length : 0,
    avgLoss: losses.length ? grossLoss / losses.length : 0,
    avgR: rs.length ? rs.reduce((s, r) => s + r, 0) / rs.length : null,
    largestWin: wins.length ? Math.max(...wins.map((t) => t.pnl)) : 0,
    largestLoss: losses.length ? Math.min(...losses.map((t) => t.pnl)) : 0,
    maxDrawdown,
    maxDrawdownPct,
    currentStreak,
    bestStreak,
    worstStreak,
    totalLots: closed.reduce((s, t) => s + t.lotSize, 0),
    avgHoldMinutes: holds.length ? holds.reduce((s, m) => s + m, 0) / holds.length : null,
    equity,
    equityCurve,
    byInstrument: bucketize(closed, (t) => t.instrument),
    byStrategy: bucketize(closed, (t) => t.strategy ?? "Unclassified"),
    byWeekday: bucketize(
      closed,
      (t) => WEEKDAYS[new Date(t.closedAt ?? t.openedAt).getDay()],
      WEEKDAYS,
    ),
    bySession: bucketize(
      closed,
      (t) => sessionOf(new Date(t.openedAt).getUTCHours()),
      ["Asia", "London", "New York", "Late"],
    ),
    dailyPnl,
    ruleStats,
    overallAdherence,
    bestDay: bestDayEntry ? { date: bestDayEntry[0], pnl: bestDayEntry[1] } : null,
    worstDay: worstDayEntry ? { date: worstDayEntry[0], pnl: worstDayEntry[1] } : null,
    greenDays: dayEntries.filter(([, v]) => v > 0).length,
    redDays: dayEntries.filter(([, v]) => v < 0).length,
    openExposure,
  };
}

export function emptyStats(startingBalance: number): Stats {
  return computeStats([], [], startingBalance);
}

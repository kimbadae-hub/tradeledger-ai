import type { Rule, Trade } from "@/db/schema";
import { money, num, pct } from "./format";
import { INSTRUMENTS, computePnl, findInstrument, INSTRUMENT_MAP } from "./instruments";
import type { Stats } from "./stats";

export type TradeDraft = {
  instrument: string;
  direction: "long" | "short";
  lotSize: number;
  entryPrice: number;
  exitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  strategy: string | null;
  emotion: string | null;
  confidence: number | null;
  notes: string | null;
  tags: string[];
  status: "closed" | "open";
  openedAt: string;
  closedAt: string | null;
};

export type AiContext = {
  userName: string;
  stage: string;
  stats: Stats;
  rules: Rule[];
  trades: Trade[];
};

export type AiReply = {
  reply: string;
  draft: TradeDraft | null;
  engine: "openai" | "local";
};

const STRATEGY_HINTS: Array<[RegExp, string]> = [
  [/break\s?out|breakout/i, "Breakout"],
  [/pull\s?back|pullback|retest/i, "Pullback"],
  [/trend|continuation/i, "Trend continuation"],
  [/reversal|revers/i, "Reversal"],
  [/order block|supply|demand|zone/i, "Supply/Demand"],
  [/fib/i, "Fibonacci"],
  [/news|nfp|cpi|fomc/i, "News driven"],
  [/scalp/i, "Scalp"],
  [/swing/i, "Swing"],
  [/range|consolidat/i, "Range"],
  [/mean reversion|fade/i, "Mean reversion"],
];

const EMOTION_HINTS: Array<[RegExp, string]> = [
  [/fomo/i, "FOMO"],
  [/fear|scared|afraid/i, "Fear"],
  [/greed/i, "Greed"],
  [/calm|patient|disciplined/i, "Calm"],
  [/revenge|angry|frustrat/i, "Revenge"],
  [/confident/i, "Confident"],
];

function detectInstrument(text: string): string | null {
  const lower = text.toLowerCase();
  let best: { symbol: string; len: number } | null = null;
  for (const inst of INSTRUMENTS) {
    for (const alias of inst.aliases) {
      if (lower.includes(alias) && (!best || alias.length > best.len)) {
        best = { symbol: inst.symbol, len: alias.length };
      }
    }
    if (lower.includes(inst.symbol.toLowerCase()) && (!best || inst.symbol.length > best.len)) {
      best = { symbol: inst.symbol, len: inst.symbol.length };
    }
  }
  return best?.symbol ?? null;
}

function detectDirection(text: string): "long" | "short" {
  const lower = text.toLowerCase();
  const shortHit = /\b(short|shorted|sell|sold|selling|bearish)\b/.test(lower);
  const longHit = /\b(long|longs|bought|buy|buying|bullish)\b/.test(lower);
  if (shortHit && !longHit) return "short";
  if (longHit && !shortHit) return "long";
  if (shortHit && longHit) {
    return lower.indexOf("short") < lower.indexOf("long") ? "short" : "long";
  }
  return "long";
}

type NumTok = { value: number; index: number; hasDecimal: boolean };

function numberTokens(text: string): NumTok[] {
  const re = /\d+(?:[.,]\d+)?/g;
  const out: NumTok[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const raw = m[0];
    out.push({
      value: Number(raw.replace(",", ".")),
      index: m.index,
      hasDecimal: /[.,]/.test(raw),
    });
  }
  return out;
}

export function extractTradeDraft(text: string): {
  draft: TradeDraft | null;
  detected: string[];
} {
  const detected: string[] = [];
  const instrument = detectInstrument(text);
  if (instrument) detected.push(`instrument → ${instrument}`);
  const direction = detectDirection(text);
  detected.push(`direction → ${direction}`);

  const tokens = numberTokens(text);
  const lotMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:lots?|lot size|size)\b/i);
  const lotFromLabel = text.match(/(?:lot(?:\s*size)?|size|volume)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  let lotSize = lotMatch ? Number(lotMatch[1].replace(",", ".")) : NaN;
  if (Number.isNaN(lotSize) && lotFromLabel) lotSize = Number(lotFromLabel[1].replace(",", "."));
  const lotToken = lotMatch ? tokens.find((t) => t.index === lotMatch.index) : undefined;
  if (!Number.isNaN(lotSize)) detected.push(`lot size → ${lotSize}`);

  const priceLike = tokens.filter(
    (t) => t !== lotToken && t.value > 0.00005 && (t.hasDecimal || t.value >= 10),
  );

  const entryMatch = text.match(/(?:entry|entered|at|from|opened)\D{0,12}(\d+(?:[.,]\d+)?)/i);
  const exitMatch = text.match(
    /(?:exit|exited|closed|close|sold at|sold|tp hit|target)\D{0,12}(\d+(?:[.,]\d+)?)/i,
  );
  const slMatch = text.match(/(?:sl|stop(?:\s*loss)?|stoploss)\D{0,12}(\d+(?:[.,]\d+)?)/i);
  const tpMatch = text.match(/(?:tp|take\s*profit|target|profit target)\D{0,12}(\d+(?:[.,]\d+)?)/i);

  let entryPrice = entryMatch ? Number(entryMatch[1].replace(",", ".")) : NaN;
  let exitPrice = exitMatch ? Number(exitMatch[1].replace(",", ".")) : NaN;
  let stopLoss = slMatch ? Number(slMatch[1].replace(",", ".")) : NaN;
  let takeProfit = tpMatch ? Number(tpMatch[1].replace(",", ".")) : NaN;

  const used = new Set<number>();
  const takeFrom = (value: number) => {
    const tok = priceLike.find((t) => t.value === value && !used.has(t.index));
    if (tok) used.add(tok.index);
  };
  takeFrom(entryPrice);
  takeFrom(exitPrice);
  takeFrom(stopLoss);
  takeFrom(takeProfit);

  if (Number.isNaN(entryPrice)) {
    const tok = priceLike.find((t) => !used.has(t.index));
    if (tok) {
      entryPrice = tok.value;
      used.add(tok.index);
      detected.push(`entry price → ${entryPrice}`);
    }
  }
  if (Number.isNaN(exitPrice)) {
    const tok = priceLike.find((t) => !used.has(t.index));
    if (tok) {
      exitPrice = tok.value;
      used.add(tok.index);
      detected.push(`exit price → ${exitPrice}`);
    }
  }
  if (Number.isNaN(stopLoss)) {
    const tok = priceLike.find((t) => !used.has(t.index));
    if (tok) {
      stopLoss = tok.value;
      used.add(tok.index);
      detected.push(`stop loss → ${stopLoss}`);
    }
  }

  const strategy = STRATEGY_HINTS.find(([re]) => re.test(text))?.[1] ?? null;
  if (strategy) detected.push(`strategy → ${strategy}`);
  const emotionEntry = EMOTION_HINTS.find(([re]) => re.test(text));
  const emotion = emotionEntry ? emotionEntry[1] : null;
  if (emotion) detected.push(`emotion → ${emotion}`);

  const confidenceMatch = text.match(/(high|medium|low)\s*confidence/i);
  const confidence = confidenceMatch
    ? confidenceMatch[1].toLowerCase() === "high"
      ? 5
      : confidenceMatch[1].toLowerCase() === "medium"
        ? 3
        : 2
    : null;

  if (!instrument || Number.isNaN(entryPrice)) return { draft: null, detected };

  const inst = INSTRUMENT_MAP[instrument];
  const digits = inst?.digits ?? 4;
  const round = (v: number) => Number(v.toFixed(digits));

  const hasExit = !Number.isNaN(exitPrice);
  const draft: TradeDraft = {
    instrument,
    direction,
    lotSize: Number.isNaN(lotSize) ? 0.1 : Math.max(0.01, lotSize),
    entryPrice: round(entryPrice),
    exitPrice: hasExit ? round(exitPrice) : null,
    stopLoss: Number.isNaN(stopLoss) ? null : round(stopLoss),
    takeProfit: Number.isNaN(takeProfit) ? null : round(takeProfit),
    strategy,
    emotion,
    confidence,
    notes: text.trim().slice(0, 1200),
    tags: [inst?.assetClass ?? "forex", ...(strategy ? [strategy.toLowerCase()] : [])],
    status: hasExit ? "closed" : "open",
    openedAt: new Date().toISOString(),
    closedAt: hasExit ? new Date().toISOString() : null,
  };

  if (draft.exitPrice !== null) detected.push(`pnl → ${money(computePnl({ ...draft, commission: 0, swap: 0 }).net)}`);
  return { draft, detected };
}

function summaryLine(stats: Stats, currency: string): string {
  if (!stats.closedTrades) {
    return "You have no closed trades logged yet. Log your first trade and I'll start building your edge report.";
  }
  const pf =
    stats.profitFactor === null
      ? "n/a"
      : stats.profitFactor === Infinity
        ? "∞"
        : num(stats.profitFactor, 2);
  return [
    `**Snapshot** — ${stats.closedTrades} closed trades, ${money(stats.netPnl, currency)} net (${pct(
      stats.netPnl > 0 ? (stats.netPnl / Math.max(1, stats.equity - stats.netPnl)) * 100 : 0,
    )}).`,
    `Win rate ${num(stats.winRate, 1)}% · profit factor ${pf} · expectancy ${money(
      stats.expectancy,
      currency,
    )}/trade · avg R ${stats.avgR === null ? "—" : num(stats.avgR, 2)}R.`,
    `Max drawdown ${money(stats.maxDrawdown, currency)} (${num(stats.maxDrawdownPct, 1)}%) · current streak ${
      stats.currentStreak === 0 ? "flat" : `${Math.abs(stats.currentStreak)} ${stats.currentStreak > 0 ? "wins" : "losses"}`
    }.`,
  ].join("\n");
}

function instrumentLine(stats: Stats, currency: string): string {
  if (!stats.byInstrument.length) return "No instrument data yet — log a few trades first.";
  const best = stats.byInstrument[0];
  const worst = stats.byInstrument[stats.byInstrument.length - 1];
  return [
    `**Instrument edge**`,
    ...stats.byInstrument.slice(0, 5).map(
      (b) =>
        `• ${b.key}: ${b.trades} trades · ${money(b.pnl, currency)} · ${num(b.winRate, 0)}% win`,
    ),
    `Best: ${best.key} (${money(best.pnl, currency)}). Weakest: ${worst.key} (${money(
      worst.pnl,
      currency,
    )}). Consider cutting size on ${worst.key} until the setup quality improves.`,
  ].join("\n");
}

function disciplineLine(stats: Stats, rules: Rule[]): string {
  if (!rules.length) {
    return "You have no trading rules yet. Add 3–5 non-negotiable rules on the Rules page and tag them on each trade — adherence is the strongest predictor of long-term P&L.";
  }
  const lines = stats.ruleStats
    .filter((r) => r.total > 0)
    .sort((a, b) => a.adherence - b.adherence)
    .slice(0, 5)
    .map(
      (r) =>
        `• ${r.rule.title} — followed on ${r.followed}/${r.total} trades (${num(r.adherence, 0)}%), ${money(
          r.pnlWhenFollowed,
        )} P&L when followed`,
    );
  return [
    `**Discipline report** — overall rule adherence ${num(stats.overallAdherence, 0)}%.`,
    ...(lines.length ? lines : ["Tag rules on your trades to unlock per-rule adherence."]),
  ].join("\n");
}

function riskLine(text: string, stats: Stats, currency: string): string {
  const inst = detectInstrument(text);
  const tokens = numberTokens(text);
  const stop = text.match(/(?:stop|sl)\D{0,12}(\d+(?:[.,]\d+)?)/i);
  const balanceMatch = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:usd|\$|balance|account)/i);
  const riskPctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  const riskPct = riskPctMatch ? Number(riskPctMatch[1]) : 1;
  const balance = balanceMatch
    ? Number(balanceMatch[1].replace(/,/g, ""))
    : stats.equity > 0
      ? stats.equity
      : 10000;
  const riskAmount = (balance * riskPct) / 100;
  if (!inst) {
    return `Risk sizing: with a ${money(balance, currency)} account and ${num(
      riskPct,
      2,
    )}% risk you can risk ${money(riskAmount, currency)} per trade. Tell me the instrument and stop distance (e.g. "size 0.5% risk on XAUUSD, stop 2340") and I'll give you the exact lot size.`;
  }
  const instrument = INSTRUMENT_MAP[inst];
  const entry = tokens.find((t) => t.value > 0.00005 && t.value !== riskAmount)?.value ?? instrument.basePrice;
  const stopPrice = stop ? Number(stop[1].replace(",", ".")) : entry * 0.995;
  const perLot = Math.abs(entry - stopPrice) * instrument.contractSize * (instrument.quote === "USD" ? 1 : 1.08);
  const lots = perLot > 0 ? Math.max(0.01, Math.round((riskAmount / perLot) * 100) / 100) : 0.01;
  return [
    `**Position size for ${inst}**`,
    `Account ${money(balance, currency)} · risk ${num(riskPct, 2)}% = ${money(riskAmount, currency)}`,
    `Entry ≈ ${entry} · stop ≈ ${stopPrice} · stop distance ${Math.abs(entry - stopPrice).toFixed(instrument.digits)}`,
    `Suggested size: **${lots} lots** (risk ≈ ${money(lots * perLot, currency)}). Never move the stop to fit the size — change the size to fit the stop.`,
  ].join("\n");
}

function coachingLine(stats: Stats): string {
  const tips: string[] = [];
  if (stats.closedTrades >= 5 && stats.winRate < 40) {
    tips.push(
      "Your win rate is below 40% — your edge must come from R:R. Aim for 2R+ winners and cut the trades that don't reach 1R quickly.",
    );
  }
  if (stats.profitFactor !== null && stats.profitFactor < 1.2 && stats.closedTrades >= 5) {
    tips.push(
      "Profit factor under 1.2 means your losses are eating your edge. Reduce size by 30% until PF is above 1.5 for 20 trades.",
    );
  }
  if (stats.avgHoldMinutes !== null && stats.avgHoldMinutes > 480) {
    tips.push("Your average hold time is over 8 hours — check whether you are over-trading the same idea across sessions.");
  }
  if (stats.bySession.length) {
    const best = stats.bySession[0];
    tips.push(`Your ${best.key} session is your strongest (${money(best.pnl)}). Consider focusing capital there.`);
  }
  if (!tips.length) {
    tips.push(
      "Keep journaling every trade with entry, stop, target, lot size and the rule set you followed — the AI reads that structure to find your leaks.",
    );
  }
  return tips.map((t) => `• ${t}`).join("\n");
}

export function buildLocalReply(text: string, ctx: AiContext): AiReply {
  const lower = text.toLowerCase();
  const { stats, rules } = ctx;

  if (/^(hi|hey|hello|yo|good morning|good evening)\b/.test(lower.trim())) {
    return {
      engine: "local",
      draft: null,
      reply: `Hey ${ctx.userName.split(" ")[0]} 👋 I'm your trading journal AI. I can:\n• log a trade from plain English ("bought 0.5 lots EURUSD at 1.0850, closed 1.0900")\n• analyse your P&L, win rate, R-multiples and drawdown\n• audit your rule adherence and risk sizing\n• explain how to connect MT5 or set a price alert\n\nWhat do you want to work on?`,
    };
  }

  if (/(mt5|metatrader|bridge|sync)/.test(lower)) {
    return {
      engine: "local",
      draft: null,
      reply: `**Connecting MetaTrader 5**\n1. Open Settings → MT5 Bridge and enter your MT5 login, server and investor password.\n2. Copy your personal bridge token (starts with \`tl_\`).\n3. Run the bridge script from the MT5 Bridge page — it polls MT5 every 60s and POSTs closed positions to \`/api/mt5/sync\` with your token.\n4. Every synced trade lands in your journal tagged \`mt5\` with ticket, lot size, entry/exit and P&L pre-computed.\n\nMT5 investor passwords are read-only by design, so the bridge can never place or modify orders — it only reads history.`,
    };
  }

  if (/(alert|notify|notification|price level)/.test(lower)) {
    return {
      engine: "local",
      draft: null,
      reply: `**Daily price alerts**\nGo to Alerts → New alert. Pick an instrument (gold, EURUSD, NAS100, BTCUSD…), choose *rises above* or *falls below*, set the level and it will be checked against the live feed every time you open the dashboard or hit **Run check**. Triggered alerts are stored with the exact price and time so you can review whether you acted on the level. Alerts stay armed daily until you archive them.`,
    };
  }

  if (/(document|log|journal|record|add|new trade|wrote|write)/.test(lower) && !/(how|why|what)/.test(lower)) {
    const { draft, detected } = extractTradeDraft(text);
    if (draft) {
      const pnl = computePnl({
        instrument: draft.instrument,
        direction: draft.direction,
        lotSize: draft.lotSize,
        entryPrice: draft.entryPrice,
        exitPrice: draft.exitPrice,
        stopLoss: draft.stopLoss,
      });
      return {
        engine: "local",
        draft,
        reply: [
          `I parsed that into a trade record:`,
          `• ${draft.direction === "long" ? "Long" : "Short"} ${draft.lotSize} lots ${draft.instrument} @ ${draft.entryPrice}${
            draft.exitPrice ? ` → ${draft.exitPrice}` : " (still open)"
          }`,
          draft.stopLoss ? `• Stop ${draft.stopLoss}${draft.takeProfit ? ` · Target ${draft.takeProfit}` : ""}` : null,
          draft.exitPrice
            ? `• Gross P&L ${money(pnl.gross)}${pnl.rMultiple !== null ? ` · ${num(pnl.rMultiple, 2)}R` : ""} · ${pnl.pips} pips`
            : "• Open position — P&L will be marked to market when you close it",
          draft.strategy ? `• Setup: ${draft.strategy}` : null,
          `\nDetected: ${detected.join(", ")}. Review the draft below and hit **Save to journal** — you can edit anything first.`,
        ]
          .filter(Boolean)
          .join("\n"),
      };
    }
    return {
      engine: "local",
      draft: null,
      reply:
        "I couldn't find an instrument and price in that message. Try something like: `Long 0.5 lots XAUUSD entry 2338.40, stop 2332, closed at 2352.10, breakout setup`.",
    };
  }

  if (/(risk|lot size|position size|sizing|stop distance)/.test(lower)) {
    return { engine: "local", draft: null, reply: riskLine(text, stats, ctx.stats ? "USD" : "USD") };
  }

  if (/(best|worst|instrument|pair|symbol|which market)/.test(lower)) {
    return { engine: "local", draft: null, reply: instrumentLine(stats, "USD") };
  }

  if (/(rule|discipline|adherence|checklist|follow)/.test(lower)) {
    return { engine: "local", draft: null, reply: disciplineLine(stats, rules) };
  }

  if (/(win rate|winrate|profit factor|expectancy|drawdown|streak|r multiple|performance|how am i|stats|report|summary|pnl|profit)/.test(lower)) {
    return { engine: "local", draft: null, reply: summaryLine(stats, "USD") };
  }

  if (/(stage|beginner|advanced|pro|level up|progress)/.test(lower)) {
    return {
      engine: "local",
      draft: null,
      reply: `**Stage system**\n• Beginner — 0–24 closed trades. Focus: journal every trade, 1% max risk, no averaging down.\n• Advanced — 25–99 closed trades + at least 3 rules. Focus: R-multiple consistency and session selection.\n• Pro — 100+ closed trades, win rate ≥ 45% and profit factor ≥ 1.3. Focus: scaling size and protecting the equity curve.\n\nYou're currently on **${ctx.stage}** with ${stats.closedTrades} closed trades. ${coachingLine(stats)}`,
    };
  }

  if (/(chart|market|live|price now|quote)/.test(lower)) {
    return {
      engine: "local",
      draft: null,
      reply:
        "The Charts page streams live 5-minute candles for gold, FX majors, indices and crypto. Use the watchlist to pin instruments, and set an alert from any chart header so you get pinged when price reaches your level.",
    };
  }

  return {
    engine: "local",
    draft: null,
    reply: [
      summaryLine(stats, "USD"),
      "",
      "**Coach notes**",
      coachingLine(stats),
      "",
      "Ask me to log a trade, size a position, audit your rules, or explain your best/worst instruments.",
    ].join("\n"),
  };
}

const SYSTEM_PROMPT = `You are TradeLedger AI, an expert trading performance coach embedded in a trading journal app.
You have access to the trader's journal stats, rules and recent trades (JSON below).
Rules of engagement:
- Be concise, specific and data-driven. Use short paragraphs and bullet lists with **bold** labels.
- When the user describes a trade in plain English, extract a structured trade and return it in the "trade" field of your JSON response.
- Trade fields: instrument (symbol like XAUUSD, EURUSD, NAS100, BTCUSD), direction ("long"|"short"), lotSize, entryPrice, exitPrice, stopLoss, takeProfit, strategy, emotion, confidence (1-5), notes, tags (string[]), status ("closed"|"open"), openedAt (ISO), closedAt (ISO or null).
- Only include "trade" when the user is clearly logging/documenting a trade.
- Never give financial advice as a guarantee; frame risk and process.
- Respond ONLY with JSON: {"reply": string, "trade": object|null}`;

export async function callOpenAI(
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  ctx: AiContext,
): Promise<AiReply | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const context = {
    trader: ctx.userName,
    stage: ctx.stage,
    stats: {
      closedTrades: ctx.stats.closedTrades,
      winRate: Number(ctx.stats.winRate.toFixed(1)),
      netPnl: Number(ctx.stats.netPnl.toFixed(2)),
      profitFactor: ctx.stats.profitFactor,
      expectancy: Number(ctx.stats.expectancy.toFixed(2)),
      avgR: ctx.stats.avgR,
      maxDrawdown: Number(ctx.stats.maxDrawdown.toFixed(2)),
      byInstrument: ctx.stats.byInstrument.slice(0, 6),
      bySession: ctx.stats.bySession,
      ruleAdherence: ctx.stats.overallAdherence,
    },
    rules: ctx.rules.map((r) => ({ id: r.id, title: r.title, category: r.category })),
    recentTrades: ctx.trades.slice(0, 12).map((t) => ({
      instrument: t.instrument,
      direction: t.direction,
      lotSize: t.lotSize,
      entryPrice: t.entryPrice,
      exitPrice: t.exitPrice,
      stopLoss: t.stopLoss,
      takeProfit: t.takeProfit,
      pnl: t.pnl,
      rMultiple: t.rMultiple,
      strategy: t.strategy,
      notes: t.notes,
      closedAt: t.closedAt,
    })),
  };
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `${SYSTEM_PROMPT}\n\nJOURNAL CONTEXT:\n${JSON.stringify(context)}` },
          ...messages.slice(-10),
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) return null;
    const parsed = JSON.parse(content) as { reply?: string; trade?: Partial<TradeDraft> | null };
    const draft = parsed.trade ? normaliseDraft(parsed.trade) : null;
    return {
      engine: "openai",
      reply: parsed.reply ?? "Done.",
      draft,
    };
  } catch {
    return null;
  }
}

export function normaliseDraft(input: Partial<TradeDraft>): TradeDraft | null {
  const instrument = input.instrument ? findInstrument(input.instrument)?.symbol : undefined;
  const entryPrice = Number(input.entryPrice);
  if (!instrument || !Number.isFinite(entryPrice)) return null;
  const direction = input.direction === "short" ? "short" : "long";
  const exit = input.exitPrice === null || input.exitPrice === undefined ? null : Number(input.exitPrice);
  const hasExit = exit !== null && Number.isFinite(exit) && exit > 0;
  const toNum = (v: unknown): number | null => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  const openedAt = input.openedAt ? new Date(input.openedAt) : new Date();
  return {
    instrument,
    direction,
    lotSize: Math.max(0.01, Number(input.lotSize) || 0.1),
    entryPrice,
    exitPrice: hasExit ? Number(exit) : null,
    stopLoss: toNum(input.stopLoss),
    takeProfit: toNum(input.takeProfit),
    strategy: input.strategy ?? null,
    emotion: input.emotion ?? null,
    confidence: input.confidence ? Math.min(5, Math.max(1, Number(input.confidence))) : null,
    notes: input.notes ?? null,
    tags: Array.isArray(input.tags) ? input.tags.map(String).slice(0, 8) : [],
    status: hasExit ? "closed" : "open",
    openedAt: Number.isNaN(openedAt.getTime()) ? new Date().toISOString() : openedAt.toISOString(),
    closedAt: hasExit ? new Date().toISOString() : null,
  };
}

export const QUICK_PROMPTS = [
  "How am I doing this month?",
  "Log a trade: long 0.5 lots XAUUSD entry 2338.40 stop 2332.00 closed 2352.10 breakout",
  "What lot size should I use for 1% risk on NAS100 with a 60 point stop?",
  "Audit my rule adherence",
  "Which instrument is my best edge?",
];

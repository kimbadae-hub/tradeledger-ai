import { computePnl, findInstrument } from "./instruments";

export type TradeInput = {
  instrument: string;
  direction: string;
  lotSize: number;
  entryPrice: number;
  exitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  commission: number;
  swap: number;
  status: string;
  openedAt: Date;
  closedAt: Date | null;
  strategy: string | null;
  setup: string | null;
  emotion: string | null;
  confidence: number | null;
  notes: string | null;
  tags: string[];
  ruleIds: number[];
  source: string;
  ticket: string | null;
};

export type ParseResult =
  | { ok: true; value: TradeInput }
  | { ok: false; error: string };

function str(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const trimmed = v.trim();
  return trimmed.length ? trimmed : null;
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function dateOrNull(v: unknown): Date | null {
  if (!v) return null;
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseTradeInput(body: unknown): ParseResult {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid body" };
  const b = body as Record<string, unknown>;

  const rawInstrument = str(b.instrument) ?? "";
  const instrument = findInstrument(rawInstrument)?.symbol;
  if (!instrument) {
    return { ok: false, error: `Unknown instrument "${rawInstrument}". Try XAUUSD, EURUSD, NAS100, BTCUSD…` };
  }

  const direction = str(b.direction)?.toLowerCase() === "short" ? "short" : "long";
  const lotSize = numOrNull(b.lotSize) ?? 0.1;
  if (lotSize <= 0) return { ok: false, error: "Lot size must be greater than 0" };
  const entryPrice = numOrNull(b.entryPrice);
  if (entryPrice === null || entryPrice <= 0) {
    return { ok: false, error: "Entry price is required" };
  }
  const exitPrice = numOrNull(b.exitPrice);
  const stopLoss = numOrNull(b.stopLoss);
  const takeProfit = numOrNull(b.takeProfit);
  const commission = numOrNull(b.commission) ?? 0;
  const swap = numOrNull(b.swap) ?? 0;
  const status = exitPrice !== null ? "closed" : str(b.status) === "open" ? "open" : "closed";
  const openedAt = dateOrNull(b.openedAt) ?? new Date();
  const closedAt = status === "closed" ? dateOrNull(b.closedAt) ?? new Date() : null;
  const confidenceRaw = numOrNull(b.confidence);

  const pnl = computePnl({
    instrument,
    direction,
    lotSize,
    entryPrice,
    exitPrice,
    stopLoss,
    commission,
    swap,
  });

  const ruleIds = Array.isArray(b.ruleIds)
    ? b.ruleIds.map((r) => Number(r)).filter((r) => Number.isFinite(r))
    : [];
  const tags = Array.isArray(b.tags) ? b.tags.map(String).filter(Boolean).slice(0, 10) : [];

  return {
    ok: true,
    value: {
      instrument,
      direction,
      lotSize,
      entryPrice,
      exitPrice,
      stopLoss,
      takeProfit,
      commission,
      swap,
      status,
      openedAt,
      closedAt,
      strategy: str(b.strategy),
      setup: str(b.setup),
      emotion: str(b.emotion),
      confidence:
        confidenceRaw === null ? null : Math.min(5, Math.max(1, Math.round(confidenceRaw))),
      notes: str(b.notes),
      tags,
      ruleIds,
      source: str(b.source) ?? "manual",
      ticket: str(b.ticket),
    },
  };
}

export function tradeValues(input: TradeInput, userId: number) {
  const pnl = computePnl({
    instrument: input.instrument,
    direction: input.direction,
    lotSize: input.lotSize,
    entryPrice: input.entryPrice,
    exitPrice: input.exitPrice,
    stopLoss: input.stopLoss,
    commission: input.commission,
    swap: input.swap,
  });
  return {
    userId,
    ticket: input.ticket,
    instrument: input.instrument,
    assetClass: findInstrument(input.instrument)?.assetClass ?? "forex",
    direction: input.direction,
    lotSize: input.lotSize,
    entryPrice: input.entryPrice,
    exitPrice: input.exitPrice,
    stopLoss: input.stopLoss,
    takeProfit: input.takeProfit,
    commission: input.commission,
    swap: input.swap,
    pnl: Math.round(pnl.net * 100) / 100,
    rMultiple: pnl.rMultiple,
    status: input.status,
    openedAt: input.openedAt,
    closedAt: input.closedAt,
    strategy: input.strategy,
    setup: input.setup,
    emotion: input.emotion,
    confidence: input.confidence,
    notes: input.notes,
    tags: input.tags,
    ruleIds: input.ruleIds,
    source: input.source,
  };
}

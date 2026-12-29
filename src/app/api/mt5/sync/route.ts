import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trades, users } from "@/db/schema";
import { findInstrument } from "@/lib/instruments";
import { computePnl } from "@/lib/instruments";

export const dynamic = "force-dynamic";

type Mt5Trade = {
  ticket?: string | number;
  symbol?: string;
  type?: string | number;
  volume?: number | string;
  openPrice?: number | string;
  closePrice?: number | string;
  sl?: number | string;
  tp?: number | string;
  openTime?: string;
  closeTime?: string;
  profit?: number | string;
  commission?: number | string;
  swap?: number | string;
  comment?: string;
};

function resolveUser(token: string) {
  return db.select().from(users).where(eq(users.bridgeToken, token)).limit(1);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | { token?: string; trades?: Mt5Trade[] }
    | null;
  const token =
    req.headers.get("x-bridge-token") ?? body?.token ?? new URL(req.url).searchParams.get("token") ?? "";
  if (!token) return Response.json({ error: "Missing bridge token" }, { status: 401 });

  const [user] = await resolveUser(token);
  if (!user) return Response.json({ error: "Invalid bridge token" }, { status: 401 });

  const incoming = Array.isArray(body?.trades) ? body!.trades! : [];
  if (!incoming.length) return Response.json({ error: "No trades supplied" }, { status: 400 });

  let imported = 0;
  const skipped: string[] = [];

  for (const t of incoming.slice(0, 200)) {
    const instrument = findInstrument(String(t.symbol ?? ""))?.symbol;
    if (!instrument) {
      skipped.push(`unknown symbol ${t.symbol}`);
      continue;
    }
    const direction = String(t.type ?? "buy").toLowerCase().includes("sell") ? "short" : "long";
    const entryPrice = Number(t.openPrice);
    const exitPriceRaw = t.closePrice === undefined || t.closePrice === null ? null : Number(t.closePrice);
    const exitPrice = exitPriceRaw !== null && Number.isFinite(exitPriceRaw) && exitPriceRaw > 0 ? exitPriceRaw : null;
    if (!Number.isFinite(entryPrice) || entryPrice <= 0) {
      skipped.push(`bad entry price for ${instrument}`);
      continue;
    }
    const lotSize = Number(t.volume) > 0 ? Number(t.volume) : 0.1;
    const stopLoss = Number(t.sl) > 0 ? Number(t.sl) : null;
    const takeProfit = Number(t.tp) > 0 ? Number(t.tp) : null;
    const commission = Number(t.commission) || 0;
    const swap = Number(t.swap) || 0;
    const openedAt = t.openTime ? new Date(t.openTime) : new Date();
    const closedAt = exitPrice !== null ? (t.closeTime ? new Date(t.closeTime) : new Date()) : null;

    const computed = computePnl({
      instrument,
      direction,
      lotSize,
      entryPrice,
      exitPrice,
      stopLoss,
      commission,
      swap,
    });
    const reported = Number(t.profit);
    const pnl = Number.isFinite(reported) && t.profit !== undefined ? reported : computed.net;
    const risk =
      stopLoss !== null
        ? Math.abs(entryPrice - stopLoss) * lotSize * (findInstrument(instrument)?.contractSize ?? 100000)
        : 0;

    await db.insert(trades).values({
      userId: user.id,
      ticket: t.ticket ? String(t.ticket) : null,
      instrument,
      assetClass: findInstrument(instrument)?.assetClass ?? "forex",
      direction,
      lotSize,
      entryPrice,
      exitPrice,
      stopLoss,
      takeProfit,
      commission,
      swap,
      pnl: Math.round(pnl * 100) / 100,
      rMultiple: risk > 0 ? Math.round((pnl / risk) * 100) / 100 : null,
      status: exitPrice !== null ? "closed" : "open",
      openedAt: Number.isNaN(openedAt.getTime()) ? new Date() : openedAt,
      closedAt: closedAt && !Number.isNaN(closedAt.getTime()) ? closedAt : null,
      strategy: "MT5 synced",
      setup: t.comment ?? null,
      emotion: null,
      confidence: null,
      notes: t.comment ?? "Imported from MetaTrader 5 bridge",
      tags: ["mt5", findInstrument(instrument)?.assetClass ?? "forex"],
      ruleIds: [],
      source: "mt5",
    });
    imported += 1;
  }

  await db
    .update(users)
    .set({ mt5Status: "connected", mt5LastSyncAt: new Date() })
    .where(eq(users.id, user.id));

  return Response.json({ ok: true, imported, skipped, syncedAt: new Date().toISOString() });
}

export async function GET(req: Request) {
  const token = req.headers.get("x-bridge-token") ?? new URL(req.url).searchParams.get("token") ?? "";
  if (!token) return Response.json({ error: "Missing bridge token" }, { status: 401 });
  const [user] = await resolveUser(token);
  if (!user) return Response.json({ error: "Invalid bridge token" }, { status: 401 });
  return Response.json({
    ok: true,
    account: user.mt5Login,
    server: user.mt5Server,
    status: user.mt5Status,
    lastSyncAt: user.mt5LastSyncAt,
  });
}

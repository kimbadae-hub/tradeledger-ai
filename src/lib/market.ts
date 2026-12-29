import { INSTRUMENT_MAP, INSTRUMENTS, type Instrument } from "./instruments";

export type Candle = { t: number; o: number; h: number; l: number; c: number };

export type Quote = {
  symbol: string;
  instrument: string;
  name: string;
  assetClass: string;
  price: number;
  prevClose: number;
  changePct: number;
  changeAbs: number;
  high: number;
  low: number;
  candles: Candle[];
  source: "live" | "simulated";
  updatedAt: string;
};

type CacheEntry = { at: number; quote: Quote };
const cache = new Map<string, CacheEntry>();
const TTL = 45_000;

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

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

function simulate(inst: Instrument): Quote {
  const bucket = Math.floor(Date.now() / 300_000);
  const rand = mulberry32(hashString(`${inst.symbol}:${bucket}`));
  const count = 78;
  const stepMs = 5 * 60 * 1000;
  const now = Date.now();
  const drift = (rand() - 0.48) * inst.volatility * 2.4;
  const start = inst.basePrice * (1 - drift);
  const candles: Candle[] = [];
  let price = start;
  for (let i = count - 1; i >= 0; i -= 1) {
    const shock = (rand() - 0.5) * inst.volatility * inst.basePrice * 0.6;
    const open = price;
    price = Math.max(inst.basePrice * 0.5, price + shock + (inst.basePrice - price) * 0.02);
    const high = Math.max(open, price) * (1 + rand() * inst.volatility * 0.25);
    const low = Math.min(open, price) * (1 - rand() * inst.volatility * 0.25);
    candles.push({
      t: now - i * stepMs,
      o: Number(open.toFixed(inst.digits)),
      h: Number(high.toFixed(inst.digits)),
      l: Number(low.toFixed(inst.digits)),
      c: Number(price.toFixed(inst.digits)),
    });
  }
  const last = candles[candles.length - 1];
  const prevClose = candles[0].o;
  return {
    symbol: inst.symbol,
    instrument: inst.symbol,
    name: inst.name,
    assetClass: inst.assetClass,
    price: last.c,
    prevClose,
    changeAbs: last.c - prevClose,
    changePct: ((last.c - prevClose) / prevClose) * 100,
    high: Math.max(...candles.map((c) => c.h)),
    low: Math.min(...candles.map((c) => c.l)),
    candles,
    source: "simulated",
    updatedAt: new Date().toISOString(),
  };
}

type YahooChart = {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        previousClose?: number;
        regularMarketDayHigh?: number;
        regularMarketDayLow?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          open?: (number | null)[];
          high?: (number | null)[];
          low?: (number | null)[];
          close?: (number | null)[];
        }>;
      };
    }>;
  };
};

async function fetchYahoo(inst: Instrument): Promise<Quote | null> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    inst.yahoo,
  )}?range=1d&interval=5m`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
        Accept: "application/json",
      },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as YahooChart;
    const result = json.chart?.result?.[0];
    if (!result?.timestamp?.length) return null;
    const quote = result.indicators?.quote?.[0];
    const candles: Candle[] = [];
    for (let i = 0; i < result.timestamp.length; i += 1) {
      const o = quote?.open?.[i];
      const h = quote?.high?.[i];
      const l = quote?.low?.[i];
      const c = quote?.close?.[i];
      if (o == null || h == null || l == null || c == null) continue;
      candles.push({ t: result.timestamp[i] * 1000, o, h, l, c });
    }
    if (candles.length < 5) return null;
    const last = candles[candles.length - 1];
    const prevClose = result.meta?.chartPreviousClose ?? result.meta?.previousClose ?? candles[0].o;
    return {
      symbol: inst.symbol,
      instrument: inst.symbol,
      name: inst.name,
      assetClass: inst.assetClass,
      price: result.meta?.regularMarketPrice ?? last.c,
      prevClose,
      changeAbs: (result.meta?.regularMarketPrice ?? last.c) - prevClose,
      changePct: prevClose
        ? (((result.meta?.regularMarketPrice ?? last.c) - prevClose) / prevClose) * 100
        : 0,
      high: result.meta?.regularMarketDayHigh ?? Math.max(...candles.map((c) => c.h)),
      low: result.meta?.regularMarketDayLow ?? Math.min(...candles.map((c) => c.l)),
      candles,
      source: "live",
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function getQuote(instrumentSymbol: string): Promise<Quote> {
  const inst = INSTRUMENT_MAP[instrumentSymbol];
  if (!inst) {
    return simulate({
      symbol: instrumentSymbol,
      name: instrumentSymbol,
      assetClass: "forex",
      contractSize: 100000,
      quote: "USD",
      pipSize: 0.0001,
      digits: 4,
      yahoo: instrumentSymbol,
      basePrice: 100,
      aliases: [],
      volatility: 0.004,
    });
  }
  const hit = cache.get(inst.symbol);
  if (hit && Date.now() - hit.at < TTL) return hit.quote;
  const live = await fetchYahoo(inst);
  const quote = live ?? simulate(inst);
  cache.set(inst.symbol, { at: Date.now(), quote });
  return quote;
}

export async function getQuotes(symbols: string[]): Promise<Record<string, Quote>> {
  const unique = [...new Set(symbols)];
  const entries = await Promise.all(
    unique.map(async (s) => [s, await getQuote(s)] as const),
  );
  return Object.fromEntries(entries);
}

export const CHART_WATCHLIST = [
  "XAUUSD",
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "NAS100",
  "US30",
  "BTCUSD",
  "ETHUSD",
];

export const CHART_INSTRUMENTS = INSTRUMENTS.map((i) => i.symbol);

export async function marketOverview(): Promise<Quote[]> {
  return Promise.all(CHART_WATCHLIST.map((s) => getQuote(s)));
}

export function sparklinePath(candles: Candle[], width = 120, height = 34): string {
  if (!candles.length) return "";
  const closes = candles.map((c) => c.c);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  return closes
    .map((c, i) => {
      const x = (i / (closes.length - 1 || 1)) * width;
      const y = height - ((c - min) / span) * height;
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}

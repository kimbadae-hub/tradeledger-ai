export type AssetClass = "forex" | "metal" | "index" | "crypto" | "stock";

export type Instrument = {
  symbol: string;
  name: string;
  assetClass: AssetClass;
  /** Units of the base asset per 1.00 lot */
  contractSize: number;
  /** Quote currency of the pair */
  quote: string;
  /** Smallest meaningful price move */
  pipSize: number;
  digits: number;
  yahoo: string;
  basePrice: number;
  aliases: string[];
  volatility: number;
};

/** Approximate USD value of 1 unit of each quote currency. */
export const USD_PER_UNIT: Record<string, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  JPY: 0.0066,
  CHF: 1.11,
  AUD: 0.66,
  CAD: 0.73,
  NZD: 0.6,
  XAU: 1,
  XAG: 1,
};

const def = (
  symbol: string,
  name: string,
  assetClass: AssetClass,
  contractSize: number,
  quote: string,
  pipSize: number,
  digits: number,
  yahoo: string,
  basePrice: number,
  aliases: string[],
  volatility = 0.004,
): Instrument => ({
  symbol,
  name,
  assetClass,
  contractSize,
  quote,
  pipSize,
  digits,
  yahoo,
  basePrice,
  aliases,
  volatility,
});

export const INSTRUMENTS: Instrument[] = [
  def("EURUSD", "Euro / US Dollar", "forex", 100000, "USD", 0.0001, 5, "EURUSD=X", 1.0865, ["eurusd", "eur/usd", "euro", "fiber"], 0.0022),
  def("GBPUSD", "British Pound / US Dollar", "forex", 100000, "USD", 0.0001, 5, "GBPUSD=X", 1.2712, ["gbpusd", "gbp/usd", "cable", "pound"], 0.0026),
  def("USDJPY", "US Dollar / Japanese Yen", "forex", 100000, "JPY", 0.01, 3, "USDJPY=X", 151.42, ["usdjpy", "usd/jpy", "yen", "gopher"], 0.0028),
  def("AUDUSD", "Australian Dollar / US Dollar", "forex", 100000, "USD", 0.0001, 5, "AUDUSD=X", 0.6584, ["audusd", "aud/usd", "aussie"], 0.0028),
  def("USDCAD", "US Dollar / Canadian Dollar", "forex", 100000, "CAD", 0.0001, 5, "USDCAD=X", 1.3612, ["usdcad", "usd/cad", "loonie"], 0.0024),
  def("USDCHF", "US Dollar / Swiss Franc", "forex", 100000, "CHF", 0.0001, 5, "USDCHF=X", 0.9012, ["usdchf", "usd/chf", "swissy"], 0.0022),
  def("NZDUSD", "New Zealand Dollar / US Dollar", "forex", 100000, "USD", 0.0001, 5, "NZDUSD=X", 0.6012, ["nzdusd", "nzd/usd", "kiwi"], 0.003),
  def("EURGBP", "Euro / British Pound", "forex", 100000, "GBP", 0.0001, 5, "EURGBP=X", 0.8542, ["eurgbp", "eur/gbp"], 0.0018),
  def("EURJPY", "Euro / Japanese Yen", "forex", 100000, "JPY", 0.01, 3, "EURJPY=X", 164.35, ["eurjpy", "eur/jpy"], 0.003),
  def("GBPJPY", "British Pound / Japanese Yen", "forex", 100000, "JPY", 0.01, 3, "GBPJPY=X", 192.48, ["gbpjpy", "gbp/jpy", "beast"], 0.0038),
  def("XAUUSD", "Gold / US Dollar", "metal", 100, "USD", 0.01, 2, "GC=F", 2338.4, ["xauusd", "gold", "xau", "gc"], 0.006),
  def("XAGUSD", "Silver / US Dollar", "metal", 5000, "USD", 0.001, 3, "SI=F", 27.42, ["xagusd", "silver", "xag", "si"], 0.009),
  def("US30", "Dow Jones 30", "index", 1, "USD", 1, 2, "^DJI", 39150, ["us30", "dow", "dowjones", "dj30", "yahoo"], 0.005),
  def("NAS100", "Nasdaq 100", "index", 1, "USD", 1, 2, "^NDX", 18420, ["nas100", "nasdaq", "ndx", "us100", "tech100"], 0.007),
  def("SPX500", "S&P 500", "index", 1, "USD", 0.1, 2, "^GSPC", 5480, ["spx500", "sp500", "s&p", "es", "spx"], 0.005),
  def("GER40", "DAX 40", "index", 1, "USD", 0.1, 2, "^GDAXI", 18320, ["ger40", "dax", "germany40"], 0.006),
  def("UK100", "FTSE 100", "index", 1, "USD", 0.1, 2, "^FTSE", 8210, ["uk100", "ftse"], 0.005),
  def("BTCUSD", "Bitcoin / US Dollar", "crypto", 1, "USD", 0.1, 2, "BTC-USD", 64250, ["btcusd", "bitcoin", "btc", "xbt"], 0.018),
  def("ETHUSD", "Ethereum / US Dollar", "crypto", 1, "USD", 0.1, 2, "ETH-USD", 3420, ["ethusd", "ethereum", "eth"], 0.022),
  def("SOLUSD", "Solana / US Dollar", "crypto", 1, "USD", 0.01, 3, "SOL-USD", 148.2, ["solusd", "solana", "sol"], 0.03),
  def("XRPUSD", "Ripple / US Dollar", "crypto", 1, "USD", 0.0001, 4, "XRP-USD", 0.52, ["xrpusd", "ripple", "xrp"], 0.03),
  def("AAPL", "Apple Inc.", "stock", 1, "USD", 0.01, 2, "AAPL", 212.4, ["aapl", "apple"], 0.012),
  def("TSLA", "Tesla Inc.", "stock", 1, "USD", 0.01, 2, "TSLA", 248.6, ["tsla", "tesla"], 0.026),
  def("NVDA", "NVIDIA Corp.", "stock", 1, "USD", 0.01, 2, "NVDA", 126.8, ["nvda", "nvidia"], 0.024),
  def("MSFT", "Microsoft Corp.", "stock", 1, "USD", 0.01, 2, "MSFT", 448.2, ["msft", "microsoft"], 0.013),
];

export const INSTRUMENT_MAP: Record<string, Instrument> = Object.fromEntries(
  INSTRUMENTS.map((i) => [i.symbol, i]),
);

export const ASSET_CLASS_LABEL: Record<AssetClass, string> = {
  forex: "Forex",
  metal: "Metals",
  index: "Indices",
  crypto: "Crypto",
  stock: "Stocks",
};

export function findInstrument(input: string): Instrument | undefined {
  const key = input.trim().toLowerCase().replace(/[\s_-]/g, "");
  if (!key) return undefined;
  const direct = INSTRUMENTS.find((i) => i.symbol.toLowerCase() === key);
  if (direct) return direct;
  return INSTRUMENTS.find((i) => i.aliases.some((a) => a.replace(/[\s_-]/g, "") === key));
}

export function instrumentLabel(symbol: string): string {
  const inst = INSTRUMENT_MAP[symbol];
  return inst ? inst.name : symbol;
}

export function assetClassOf(symbol: string): AssetClass {
  return INSTRUMENT_MAP[symbol]?.assetClass ?? "forex";
}

export type PnlInput = {
  instrument: string;
  direction: string;
  lotSize: number;
  entryPrice: number;
  exitPrice?: number | null;
  stopLoss?: number | null;
  commission?: number | null;
  swap?: number | null;
};

export type PnlResult = {
  gross: number;
  net: number;
  rMultiple: number | null;
  pips: number;
  riskAmount: number | null;
  rewardAmount: number | null;
  riskReward: number | null;
  outcome: "win" | "loss" | "breakeven";
};

/**
 * Contract-aware P&L. Forex pairs convert the quote currency to USD using
 * approximate spot rates, indices/crypto/stocks use a 1-unit contract.
 */
export function computePnl(input: PnlInput): PnlResult {
  const inst = INSTRUMENT_MAP[input.instrument];
  const contractSize = inst?.contractSize ?? 100000;
  const usdPerQuote = USD_PER_UNIT[inst?.quote ?? "USD"] ?? 1;
  const pipSize = inst?.pipSize ?? 0.0001;
  const exit = input.exitPrice ?? input.entryPrice;
  const dir = input.direction === "short" ? -1 : 1;
  const priceDiff = (exit - input.entryPrice) * dir;
  const gross = priceDiff * input.lotSize * contractSize * usdPerQuote;
  const costs = (input.commission ?? 0) + (input.swap ?? 0);
  const net = gross - costs;

  const sl = input.stopLoss ?? null;
  let riskAmount: number | null = null;
  let rewardAmount: number | null = null;
  let rMultiple: number | null = null;
  let riskReward: number | null = null;

  if (sl !== null && sl !== input.entryPrice) {
    const slDiff = Math.abs(sl - input.entryPrice) * input.lotSize * contractSize * usdPerQuote;
    riskAmount = slDiff + costs;
    if (riskAmount > 0) rMultiple = net / riskAmount;
    const tp = inst ? null : null;
    void tp;
  }

  const tp = input as PnlInput & { takeProfit?: number | null };
  if (tp.takeProfit && sl !== null) {
    rewardAmount =
      Math.abs(tp.takeProfit - input.entryPrice) * input.lotSize * contractSize * usdPerQuote;
    if (riskAmount && riskAmount > 0) riskReward = rewardAmount / riskAmount;
  }

  const outcome: PnlResult["outcome"] =
    Math.abs(net) < 0.01 ? "breakeven" : net > 0 ? "win" : "loss";

  return {
    gross,
    net,
    rMultiple: rMultiple === null ? null : Math.round(rMultiple * 100) / 100,
    pips: Math.round((priceDiff / pipSize) * 10) / 10,
    riskAmount,
    rewardAmount,
    riskReward: riskReward === null ? null : Math.round(riskReward * 100) / 100,
    outcome,
  };
}

export function lotSizeForRisk(
  instrument: string,
  entryPrice: number,
  stopLoss: number,
  riskAmount: number,
): number {
  const inst = INSTRUMENT_MAP[instrument];
  if (!inst) return 0.1;
  const usdPerQuote = USD_PER_UNIT[inst.quote] ?? 1;
  const perLot = Math.abs(entryPrice - stopLoss) * inst.contractSize * usdPerQuote;
  if (perLot <= 0) return 0.1;
  return Math.max(0.01, Math.round((riskAmount / perLot) * 100) / 100);
}

export function formatPrice(value: number | null | undefined, symbol?: string): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const digits = symbol ? INSTRUMENT_MAP[symbol]?.digits ?? 2 : value >= 100 ? 2 : 4;
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

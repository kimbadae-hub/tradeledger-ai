"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Quote } from "@/lib/market";
import { CandleChart, Sparkline } from "@/components/charts";

type InstrumentOption = { symbol: string; name: string; assetClass: string };

export default function ChartExplorer({
  initialQuotes,
  instruments,
  watchlist,
}: {
  initialQuotes: Record<string, Quote>;
  instruments: InstrumentOption[];
  watchlist: string[];
}) {
  const [selected, setSelected] = useState(watchlist[0] ?? "XAUUSD");
  const [quotes, setQuotes] = useState<Record<string, Quote>>(initialQuotes);
  const [busy, setBusy] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string>(new Date().toISOString());
  const [auto, setAuto] = useState(true);

  const load = useCallback(async (symbol: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/market?symbol=${encodeURIComponent(symbol)}`, { cache: "no-store" });
      const json = (await res.json()) as { quote?: Quote };
      if (json.quote) {
        setQuotes((q) => ({ ...q, [symbol]: json.quote as Quote }));
        setUpdatedAt(new Date().toISOString());
      }
    } catch {
      /* keep last known quote */
    }
    setBusy(false);
  }, []);

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => {
      void load(selected);
    }, 45_000);
    return () => clearInterval(id);
  }, [auto, selected, load]);

  const quote = quotes[selected];
  const grouped = useMemo(() => {
    const map = new Map<string, InstrumentOption[]>();
    for (const inst of instruments) {
      if (!map.has(inst.assetClass)) map.set(inst.assetClass, []);
      map.get(inst.assetClass)!.push(inst);
    }
    return [...map.entries()];
  }, [instruments]);

  return (
    <div className="grid lg:grid-cols-[1fr_300px] gap-3">
      <div className="space-y-3">
        <div className="card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[18px] font-bold tracking-tight">{selected}</h2>
                <span className={`chip ${quote?.source === "live" ? "chip-up" : ""}`}>
                  {quote?.source === "live" ? "live feed" : "simulated"}
                </span>
                <span className="chip">{quote?.assetClass ?? "market"}</span>
              </div>
              <div className="text-[11px] text-[var(--muted)] mt-0.5">{quote?.name ?? "—"}</div>
              <div className="flex items-end gap-3 mt-2">
                <span className="mono text-[28px] font-bold leading-none">
                  {quote ? quote.price.toLocaleString("en-US", { maximumFractionDigits: quote.price > 100 ? 2 : 4 }) : "—"}
                </span>
                <span
                  className={`mono text-[12px] font-semibold ${
                    (quote?.changePct ?? 0) >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"
                  }`}
                >
                  {(quote?.changePct ?? 0) >= 0 ? "▲" : "▼"} {Math.abs(quote?.changePct ?? 0).toFixed(2)}% (
                  {(quote?.changeAbs ?? 0) >= 0 ? "+" : ""}
                  {(quote?.changeAbs ?? 0).toFixed(quote && quote.price > 100 ? 2 : 4)})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
                auto-refresh
              </label>
              <button className="btn btn-sm" onClick={() => load(selected)} disabled={busy}>
                {busy ? "…" : "Refresh"}
              </button>
              <Link href={`/alerts?instrument=${selected}`} className="btn btn-sm btn-primary">
                + Alert
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
            {[
              { l: "Day high", v: quote?.high },
              { l: "Day low", v: quote?.low },
              { l: "Prev close", v: quote?.prevClose },
              { l: "Candles", v: quote?.candles.length },
            ].map((s) => (
              <div key={s.l} className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                <div className="text-[9.5px] uppercase tracking-wide text-[var(--muted)]">{s.l}</div>
                <div className="mono text-[12px] font-semibold">
                  {typeof s.v === "number"
                    ? s.v.toLocaleString("en-US", { maximumFractionDigits: quote && quote.price > 100 ? 2 : 4 })
                    : (s.v ?? "—")}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 -mx-1">
            {quote ? (
              <CandleChart
                candles={quote.candles}
                symbol={selected}
                digits={quote.price > 100 ? 2 : quote.price > 10 ? 3 : 4}
                height={330}
              />
            ) : (
              <div className="h-[330px] grid place-items-center text-xs text-[var(--muted)]">
                Loading market data…
              </div>
            )}
          </div>
          <div className="flex items-center justify-between text-[10px] text-[var(--muted)] mt-1">
            <span>5-minute candles · updated {new Date(updatedAt).toLocaleTimeString()}</span>
            <span>Data may be delayed or simulated when the feed is unavailable.</span>
          </div>
        </div>

        <div className="card p-4">
          <div className="text-[13px] font-semibold text-white mb-2">Watchlist</div>
          <div className="grid sm:grid-cols-2 gap-2">
            {watchlist.map((symbol) => {
              const q = quotes[symbol];
              return (
                <button
                  key={symbol}
                  onClick={() => setSelected(symbol)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                    selected === symbol
                      ? "border-[rgba(99,102,241,0.6)] bg-[rgba(99,102,241,0.12)]"
                      : "border-[var(--border)] bg-white/[0.02] hover:bg-white/[0.05]"
                  }`}
                >
                  <div>
                    <div className="text-[12px] font-semibold text-white">{symbol}</div>
                    <div className="mono text-[10.5px] text-[var(--muted)]">
                      {q ? q.price.toLocaleString("en-US", { maximumFractionDigits: q.price > 100 ? 2 : 4 }) : "—"}
                    </div>
                  </div>
                  {q ? <Sparkline candles={q.candles.slice(-40)} positive={q.changePct >= 0} width={64} height={22} /> : null}
                  <span
                    className={`mono text-[10.5px] font-semibold ${
                      (q?.changePct ?? 0) >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"
                    }`}
                  >
                    {(q?.changePct ?? 0) >= 0 ? "+" : ""}
                    {(q?.changePct ?? 0).toFixed(2)}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card p-4 h-fit">
        <div className="text-[13px] font-semibold text-white">All instruments</div>
        <p className="text-[11px] text-[var(--muted)] mt-1 mb-2">
          Tap any market to load its live 5-minute chart.
        </p>
        <div className="space-y-3 max-h-[560px] overflow-y-auto scroll-thin pr-1">
          {grouped.map(([label, items]) => (
            <div key={label}>
              <div className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--muted)] font-semibold mb-1">
                {label}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {items.map((i) => (
                  <button
                    key={i.symbol}
                    onClick={() => setSelected(i.symbol)}
                    className={`chip ${selected === i.symbol ? "chip-brand" : ""}`}
                    title={i.name}
                  >
                    {i.symbol}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

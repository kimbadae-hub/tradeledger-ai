"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { money, num, shortDate } from "@/lib/format";

export type TradeRow = {
  id: number;
  instrument: string;
  direction: string;
  lotSize: number;
  entryPrice: number;
  exitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  pnl: number;
  rMultiple: number | null;
  status: string;
  openedAt: string;
  closedAt: string | null;
  strategy: string | null;
  emotion: string | null;
  confidence: number | null;
  notes: string | null;
  tags: string[];
  source: string;
  ticket: string | null;
};

const PAGE = 20;

export default function TradeTable({
  trades,
  currency,
}: {
  trades: TradeRow[];
  currency: string;
}) {
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState("all");
  const [side, setSide] = useState("all");
  const [sort, setSort] = useState<"date" | "pnl" | "r">("date");
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(() => {
    let rows = trades.filter((t) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.instrument.toLowerCase().includes(q) ||
        (t.strategy ?? "").toLowerCase().includes(q) ||
        (t.notes ?? "").toLowerCase().includes(q) ||
        (t.tags ?? []).some((tag) => tag.toLowerCase().includes(q));
      const matchesOutcome =
        outcome === "all" ||
        (outcome === "win" && t.pnl > 0) ||
        (outcome === "loss" && t.pnl < 0) ||
        (outcome === "be" && t.pnl === 0) ||
        (outcome === "open" && t.status === "open");
      const matchesSide = side === "all" || t.direction === side;
      return matchesQuery && matchesOutcome && matchesSide;
    });
    rows = [...rows].sort((a, b) => {
      if (sort === "pnl") return b.pnl - a.pnl;
      if (sort === "r") return (b.rMultiple ?? -99) - (a.rMultiple ?? -99);
      return new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime();
    });
    return rows;
  }, [trades, query, outcome, side, sort]);

  const totals = useMemo(() => {
    const pnl = filtered.reduce((s, t) => s + t.pnl, 0);
    const wins = filtered.filter((t) => t.pnl > 0).length;
    const closed = filtered.filter((t) => t.status === "closed").length;
    return { pnl, wins, closed, winRate: closed ? (wins / closed) * 100 : 0 };
  }, [filtered]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <input
          className="input max-w-[220px]"
          placeholder="Search instrument, setup, notes…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className="select max-w-[130px]" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          <option value="all">All outcomes</option>
          <option value="win">Wins</option>
          <option value="loss">Losses</option>
          <option value="be">Breakeven</option>
          <option value="open">Open</option>
        </select>
        <select className="select max-w-[120px]" value={side} onChange={(e) => setSide(e.target.value)}>
          <option value="all">Both sides</option>
          <option value="long">Long</option>
          <option value="short">Short</option>
        </select>
        <select
          className="select max-w-[140px]"
          value={sort}
          onChange={(e) => setSort(e.target.value as "date" | "pnl" | "r")}
        >
          <option value="date">Newest first</option>
          <option value="pnl">Biggest P&L</option>
          <option value="r">Best R</option>
        </select>
        <div className="ml-auto flex items-center gap-2 text-[11px] text-[var(--muted)]">
          <span className="mono">
            {filtered.length} trades · {totals.closed} closed · {num(totals.winRate, 1)}% win
          </span>
          <span className={`mono font-semibold ${totals.pnl >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
            {totals.pnl >= 0 ? "+" : ""}
            {money(totals.pnl, currency)}
          </span>
        </div>
      </div>

      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th>Date</th>
              <th>Instrument</th>
              <th>Side</th>
              <th className="text-right">Lots</th>
              <th className="text-right">Entry</th>
              <th className="text-right">Exit</th>
              <th className="text-right">SL / TP</th>
              <th className="text-right">R</th>
              <th className="text-right">P&L</th>
              <th>Setup</th>
              <th>Source</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, limit).map((t) => (
              <tr key={t.id}>
                <td className="text-[11px] text-[var(--muted)]">{shortDate(t.openedAt)}</td>
                <td>
                  <Link href={`/trades/${t.id}`} className="font-semibold text-white hover:text-[#a5b4fc]">
                    {t.instrument}
                  </Link>
                  {t.ticket ? <div className="text-[10px] text-[var(--muted)] mono">#{t.ticket}</div> : null}
                </td>
                <td className={t.direction === "long" ? "text-[var(--up)]" : "text-[var(--down)]"}>
                  {t.direction === "long" ? "▲" : "▼"} {t.direction}
                </td>
                <td className="text-right mono">{num(t.lotSize, 2)}</td>
                <td className="text-right mono">{num(t.entryPrice, 4)}</td>
                <td className="text-right mono">{t.exitPrice === null ? "—" : num(t.exitPrice, 4)}</td>
                <td className="text-right mono text-[10.5px] text-[var(--muted)]">
                  {t.stopLoss === null ? "—" : num(t.stopLoss, 4)}
                  <br />
                  {t.takeProfit === null ? "" : num(t.takeProfit, 4)}
                </td>
                <td className={`text-right mono ${(t.rMultiple ?? 0) >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
                  {t.rMultiple === null ? "—" : `${num(t.rMultiple, 2)}R`}
                </td>
                <td className={`text-right mono font-semibold ${t.pnl >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
                  {t.status === "open" ? "open" : `${t.pnl >= 0 ? "+" : ""}${money(t.pnl, currency)}`}
                </td>
                <td className="text-[11px] text-[var(--muted)]">{t.strategy ?? "—"}</td>
                <td>
                  <span className={`chip ${t.source === "mt5" ? "chip-brand" : t.source === "ai" ? "chip-up" : ""}`}>
                    {t.source}
                  </span>
                </td>
                <td className="text-right">
                  <Link href={`/trades/${t.id}`} className="text-[11px] text-[#a5b4fc] hover:underline">
                    open
                  </Link>
                </td>
              </tr>
            ))}
            {!filtered.length ? (
              <tr>
                <td colSpan={12} className="text-center text-[var(--muted)] py-8 text-xs">
                  No trades match those filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {filtered.length > limit ? (
        <div className="mt-3 flex justify-center">
          <button className="btn btn-sm" onClick={() => setLimit((l) => l + PAGE)}>
            Show more ({filtered.length - limit} left)
          </button>
        </div>
      ) : null}
    </div>
  );
}

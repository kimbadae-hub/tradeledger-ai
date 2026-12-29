"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ASSET_CLASS_LABEL, INSTRUMENTS, computePnl, lotSizeForRisk } from "@/lib/instruments";
import { money, num, toLocalInput } from "@/lib/format";

export type TradeFormValues = {
  instrument: string;
  direction: string;
  lotSize: string;
  entryPrice: string;
  exitPrice: string;
  stopLoss: string;
  takeProfit: string;
  commission: string;
  swap: string;
  openedAt: string;
  closedAt: string;
  strategy: string;
  emotion: string;
  confidence: string;
  notes: string;
  tags: string;
  ruleIds: number[];
  status: string;
};

export type TradeFormInitial = Partial<TradeFormValues>;

const EMPTY: TradeFormValues = {
  instrument: "XAUUSD",
  direction: "long",
  lotSize: "0.10",
  entryPrice: "",
  exitPrice: "",
  stopLoss: "",
  takeProfit: "",
  commission: "0",
  swap: "0",
  openedAt: toLocalInput(new Date()),
  closedAt: "",
  strategy: "",
  emotion: "",
  confidence: "3",
  notes: "",
  tags: "",
  ruleIds: [],
  status: "closed",
};

const STRATEGIES = [
  "Breakout",
  "Pullback",
  "Trend continuation",
  "Reversal",
  "Supply/Demand",
  "Range",
  "News driven",
  "Scalp",
  "Swing",
];

const EMOTIONS = ["Calm", "Confident", "FOMO", "Fear", "Greed", "Revenge", "Bored"];

export default function TradeForm({
  rules,
  initial,
  tradeId,
  accountBalance,
  riskPerTrade,
  collapsible = false,
  defaultOpen = false,
}: {
  rules: Array<{ id: number; title: string; category: string }>;
  initial?: TradeFormInitial;
  tradeId?: number;
  accountBalance: number;
  riskPerTrade: number;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(!collapsible || defaultOpen);
  const [form, setForm] = useState<TradeFormValues>({ ...EMPTY, ...initial });
  const [riskPct, setRiskPct] = useState(String(riskPerTrade || 1));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const set = <K extends keyof TradeFormValues>(key: K, value: TradeFormValues[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const entry = Number(form.entryPrice);
  const exit = form.exitPrice === "" ? null : Number(form.exitPrice);
  const sl = form.stopLoss === "" ? null : Number(form.stopLoss);
  const lot = Number(form.lotSize) || 0;
  const valid = Number.isFinite(entry) && entry > 0 && lot > 0;

  const preview = useMemo(() => {
    if (!valid) return null;
    return computePnl({
      instrument: form.instrument,
      direction: form.direction,
      lotSize: lot,
      entryPrice: entry,
      exitPrice: exit,
      stopLoss: sl,
      commission: Number(form.commission) || 0,
      swap: Number(form.swap) || 0,
    });
  }, [valid, form.instrument, form.direction, lot, entry, exit, sl, form.commission, form.swap]);

  const suggestedLots = useMemo(() => {
    if (!valid || sl === null || sl === entry) return null;
    const riskAmount = (accountBalance * (Number(riskPct) || 0)) / 100;
    return lotSizeForRisk(form.instrument, entry, sl, riskAmount);
  }, [valid, sl, entry, form.instrument, riskPct, accountBalance]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof INSTRUMENTS>();
    for (const inst of INSTRUMENTS) {
      const label = ASSET_CLASS_LABEL[inst.assetClass];
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(inst);
    }
    return [...map.entries()];
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!valid) {
      setError("Enter a valid instrument lot size and entry price");
      return;
    }
    setBusy(true);
    setSaved(false);
    const payload = {
      instrument: form.instrument,
      direction: form.direction,
      lotSize: lot,
      entryPrice: entry,
      exitPrice: exit,
      stopLoss: sl,
      takeProfit: form.takeProfit === "" ? null : Number(form.takeProfit),
      commission: Number(form.commission) || 0,
      swap: Number(form.swap) || 0,
      status: exit !== null ? "closed" : form.status,
      openedAt: form.openedAt ? new Date(form.openedAt).toISOString() : new Date().toISOString(),
      closedAt: form.closedAt ? new Date(form.closedAt).toISOString() : null,
      strategy: form.strategy || null,
      setup: form.strategy || null,
      emotion: form.emotion || null,
      confidence: Number(form.confidence) || null,
      notes: form.notes || null,
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      ruleIds: form.ruleIds,
      source: "manual",
    };
    try {
      const res = await fetch(tradeId ? `/api/trades/${tradeId}` : "/api/trades", {
        method: tradeId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Could not save trade");
        setBusy(false);
        return;
      }
      setSaved(true);
      setBusy(false);
      if (!tradeId) {
        setForm({ ...EMPTY, openedAt: toLocalInput(new Date()) });
      }
      router.refresh();
    } catch {
      setError("Network error — please retry");
      setBusy(false);
    }
  };

  if (collapsible && !open) {
    return (
      <button onClick={() => setOpen(true)} className="btn btn-primary">
        + Log a trade
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="col-span-2">
          <label className="label">Instrument</label>
          <select
            className="select"
            value={form.instrument}
            onChange={(e) => set("instrument", e.target.value)}
          >
            {grouped.map(([label, items]) => (
              <optgroup key={label} label={label}>
                {items.map((i) => (
                  <option key={i.symbol} value={i.symbol}>
                    {i.symbol} — {i.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="col-span-2">
          <label className="label">Direction</label>
          <div className="grid grid-cols-2 gap-1.5">
            {(["long", "short"] as const).map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => set("direction", d)}
                className={`btn ${form.direction === d ? (d === "long" ? "btn-primary" : "btn-danger") : ""}`}
              >
                {d === "long" ? "▲ Long / Buy" : "▼ Short / Sell"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Lot size</label>
          <input
            className="input mono"
            type="number"
            step="0.01"
            min="0.01"
            value={form.lotSize}
            onChange={(e) => set("lotSize", e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Entry price</label>
          <input
            className="input mono"
            type="number"
            step="any"
            value={form.entryPrice}
            onChange={(e) => set("entryPrice", e.target.value)}
            placeholder="0.00"
            required
          />
        </div>
        <div>
          <label className="label">Exit price</label>
          <input
            className="input mono"
            type="number"
            step="any"
            value={form.exitPrice}
            onChange={(e) => set("exitPrice", e.target.value)}
            placeholder="leave empty if open"
          />
        </div>
        <div>
          <label className="label">Stop loss</label>
          <input
            className="input mono"
            type="number"
            step="any"
            value={form.stopLoss}
            onChange={(e) => set("stopLoss", e.target.value)}
            placeholder="invalidation"
          />
        </div>
        <div>
          <label className="label">Take profit</label>
          <input
            className="input mono"
            type="number"
            step="any"
            value={form.takeProfit}
            onChange={(e) => set("takeProfit", e.target.value)}
            placeholder="target"
          />
        </div>
        <div>
          <label className="label">Commission</label>
          <input
            className="input mono"
            type="number"
            step="0.01"
            value={form.commission}
            onChange={(e) => set("commission", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Swap / fees</label>
          <input
            className="input mono"
            type="number"
            step="0.01"
            value={form.swap}
            onChange={(e) => set("swap", e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-white/[0.03] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-semibold">
            Position size calculator
          </span>
          <div className="flex items-center gap-1.5">
            <input
              className="input mono w-16 py-1"
              type="number"
              step="0.1"
              min="0.1"
              value={riskPct}
              onChange={(e) => setRiskPct(e.target.value)}
            />
            <span className="text-[11px] text-[var(--muted)]">% risk</span>
            {suggestedLots ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => set("lotSize", String(suggestedLots))}
              >
                Use {suggestedLots} lots
              </button>
            ) : null}
          </div>
        </div>
        <div className="text-[11px] text-[var(--muted)] mt-1.5">
          {suggestedLots
            ? `Risking ${money((accountBalance * (Number(riskPct) || 0)) / 100)} on a ${money(
                Math.abs(entry - (sl ?? entry)) * lot * 100000,
              )} stop → suggested ${suggestedLots} lots.`
            : "Add an entry price and stop loss to size the position automatically."}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div>
          <label className="label">Opened at</label>
          <input
            className="input"
            type="datetime-local"
            value={form.openedAt}
            onChange={(e) => set("openedAt", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Closed at</label>
          <input
            className="input"
            type="datetime-local"
            value={form.closedAt}
            onChange={(e) => set("closedAt", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Strategy / setup</label>
          <select
            className="select"
            value={form.strategy}
            onChange={(e) => set("strategy", e.target.value)}
          >
            <option value="">Select setup…</option>
            {STRATEGIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Emotion</label>
          <select
            className="select"
            value={form.emotion}
            onChange={(e) => set("emotion", e.target.value)}
          >
            <option value="">Select…</option>
            {EMOTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="label">Confidence (1–5)</label>
          <input
            className="input mono"
            type="number"
            min="1"
            max="5"
            value={form.confidence}
            onChange={(e) => set("confidence", e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Tags (comma separated)</label>
          <input
            className="input"
            value={form.tags}
            onChange={(e) => set("tags", e.target.value)}
            placeholder="A+ setup, london session"
          />
        </div>
      </div>

      <div>
        <label className="label">Rules followed on this trade</label>
        <div className="flex flex-wrap gap-1.5">
          {rules.length ? (
            rules.map((r) => {
              const active = form.ruleIds.includes(r.id);
              return (
                <button
                  type="button"
                  key={r.id}
                  onClick={() =>
                    set(
                      "ruleIds",
                      active ? form.ruleIds.filter((id) => id !== r.id) : [...form.ruleIds, r.id],
                    )
                  }
                  className={`chip ${active ? "chip-up" : ""}`}
                >
                  {active ? "✓" : "+"} {r.title}
                </button>
              );
            })
          ) : (
            <span className="text-[11px] text-[var(--muted)]">
              No rules yet — add some on the Rules page.
            </span>
          )}
        </div>
      </div>

      <div>
        <label className="label">Journal notes</label>
        <textarea
          className="textarea"
          rows={3}
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Why did you take it? What did you see? What would you repeat?"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-white/[0.03] px-3 py-2.5">
        <div className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-semibold">
          Live P&amp;L
        </div>
        <div
          className={`mono text-[15px] font-bold ${
            preview ? (preview.net >= 0 ? "text-[var(--up)]" : "text-[var(--down)]") : "text-[var(--muted)]"
          }`}
        >
          {preview ? `${preview.net >= 0 ? "+" : ""}${money(preview.net)}` : "—"}
        </div>
        <div className="mono text-[11px] text-[var(--muted)]">
          {preview
            ? `${preview.rMultiple !== null ? `${num(preview.rMultiple, 2)}R` : "no stop"} · ${
                preview.pips
              } pips · gross ${money(preview.gross)}`
            : "enter entry price"}
        </div>
        {preview?.riskReward ? (
          <span className="chip chip-brand">R:R {num(preview.riskReward, 2)}</span>
        ) : null}
      </div>

      {error ? (
        <div className="text-[12px] text-[var(--down)] bg-[rgba(251,113,133,0.1)] border border-[rgba(251,113,133,0.3)] rounded-lg px-3 py-2">
          {error}
        </div>
      ) : null}
      {saved ? (
        <div className="text-[12px] text-[var(--up)] bg-[rgba(52,211,153,0.1)] border border-[rgba(52,211,153,0.3)] rounded-lg px-3 py-2">
          Trade saved to your journal ✓
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : tradeId ? "Update trade" : "Save to journal"}
        </button>
        {collapsible ? (
          <button type="button" className="btn" onClick={() => setOpen(false)}>
            Close
          </button>
        ) : null}
      </div>
    </form>
  );
}

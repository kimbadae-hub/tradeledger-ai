"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { num } from "@/lib/format";

export type AlertItem = {
  id: number;
  instrument: string;
  condition: string;
  targetPrice: number;
  note: string | null;
  isActive: boolean;
  isDaily: boolean;
  triggeredAt: string | null;
  triggeredPrice: number | null;
};

export default function AlertManager({
  alerts,
  live,
  instruments,
  defaultInstrument,
}: {
  alerts: AlertItem[];
  live: Record<string, { price: number; changePct: number }>;
  instruments: Array<{ symbol: string; name: string }>;
  defaultInstrument?: string;
}) {
  const router = useRouter();
  const [instrument, setInstrument] = useState(defaultInstrument ?? "XAUUSD");
  const [condition, setCondition] = useState("above");
  const [targetPrice, setTargetPrice] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instrument, condition, targetPrice: Number(targetPrice), note }),
    });
    const json = (await res.json()) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Could not create alert");
      return;
    }
    setTargetPrice("");
    setNote("");
    setMessage("Alert armed — it will be checked against the live feed.");
    router.refresh();
  };

  const runCheck = async () => {
    setChecking(true);
    setMessage(null);
    const res = await fetch("/api/alerts/check", { method: "POST" });
    const json = (await res.json()) as { triggered?: number; checkedAt?: string };
    setChecking(false);
    setMessage(
      json.triggered
        ? `${json.triggered} alert${json.triggered > 1 ? "s" : ""} triggered at ${new Date(
            json.checkedAt ?? Date.now(),
          ).toLocaleTimeString()}`
        : `Checked at ${new Date(json.checkedAt ?? Date.now()).toLocaleTimeString()} — no new triggers.`,
    );
    router.refresh();
  };

  const patch = async (id: number, body: Record<string, unknown>) => {
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    router.refresh();
  };

  const remove = async (id: number) => {
    if (!window.confirm("Delete this alert?")) return;
    await fetch(`/api/alerts?id=${id}`, { method: "DELETE" });
    router.refresh();
  };

  const armed = alerts.filter((a) => a.isActive);
  const triggered = alerts.filter((a) => a.triggeredAt);

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-3">
      <div className="space-y-3">
        <div className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <div className="text-[13px] font-semibold text-white">Armed alerts</div>
              <div className="text-[11px] text-[var(--muted)]">
                {armed.length} active · checked against the live feed on every dashboard load
              </div>
            </div>
            <button className="btn btn-sm btn-primary" onClick={runCheck} disabled={checking}>
              {checking ? "Checking…" : "⚡ Run check now"}
            </button>
          </div>

          {message ? (
            <div className="text-[11.5px] text-[var(--up)] bg-[rgba(52,211,153,0.1)] border border-[rgba(52,211,153,0.3)] rounded-lg px-3 py-2 mb-2">
              {message}
            </div>
          ) : null}

          <div className="space-y-2">
            {alerts.map((a) => {
              const price = live[a.instrument]?.price;
              const distance = price ? ((a.targetPrice - price) / price) * 100 : null;
              const hit =
                price !== undefined &&
                (a.condition === "below" ? price <= a.targetPrice : price >= a.targetPrice);
              return (
                <div
                  key={a.id}
                  className="rounded-xl border border-[var(--border)] bg-white/[0.025] px-3 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-white">{a.instrument}</span>
                      <span className={`chip ${a.condition === "above" ? "chip-up" : "chip-down"}`}>
                        {a.condition === "above" ? "rises above" : "falls below"} {a.targetPrice}
                      </span>
                      {a.isDaily ? <span className="chip">daily</span> : null}
                      {a.triggeredAt ? (
                        <span className="chip chip-brand">
                          triggered {new Date(a.triggeredAt).toLocaleTimeString()}
                          {a.triggeredPrice ? ` @ ${a.triggeredPrice}` : ""}
                        </span>
                      ) : hit ? (
                        <span className="chip chip-up">level reached</span>
                      ) : (
                        <span className="chip">{a.isActive ? "armed" : "paused"}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="mono text-[10.5px] text-[var(--muted)]">
                        live {price ?? "—"}
                        {distance !== null ? ` · ${distance > 0 ? "+" : ""}${num(distance, 2)}%` : ""}
                      </span>
                      <button className="btn btn-sm" onClick={() => patch(a.id, { isActive: !a.isActive })}>
                        {a.isActive ? "Pause" : "Resume"}
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => remove(a.id)}>
                        ✕
                      </button>
                    </div>
                  </div>
                  {a.note ? <div className="text-[11px] text-[var(--muted)] mt-1">{a.note}</div> : null}
                </div>
              );
            })}
            {!alerts.length ? (
              <div className="text-center text-[12px] text-[var(--muted)] py-8">
                No alerts yet — create your first price level on the right.
              </div>
            ) : null}
          </div>
        </div>

        {triggered.length ? (
          <div className="card p-4">
            <div className="text-[13px] font-semibold text-white mb-2">Triggered history</div>
            <div className="table-wrap">
              <table className="grid">
                <thead>
                  <tr>
                    <th>Instrument</th>
                    <th>Condition</th>
                    <th className="text-right">Target</th>
                    <th className="text-right">Trigger price</th>
                    <th className="text-right">Triggered</th>
                  </tr>
                </thead>
                <tbody>
                  {triggered.map((a) => (
                    <tr key={a.id}>
                      <td className="font-medium text-white">{a.instrument}</td>
                      <td className="text-[var(--muted)]">{a.condition}</td>
                      <td className="text-right mono">{a.targetPrice}</td>
                      <td className="text-right mono">{a.triggeredPrice ?? "—"}</td>
                      <td className="text-right text-[11px] text-[var(--muted)]">
                        {a.triggeredAt ? new Date(a.triggeredAt).toLocaleString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>

      <div className="card p-4 h-fit">
        <div className="text-[13px] font-semibold text-white">New price alert</div>
        <p className="text-[11px] text-[var(--muted)] mt-1 mb-3">
          Get notified when the market reaches your level. Alerts re-arm daily until you archive them.
        </p>
        <form onSubmit={create} className="space-y-2.5">
          <div>
            <label className="label">Instrument</label>
            <select className="select" value={instrument} onChange={(e) => setInstrument(e.target.value)}>
              {instruments.map((i) => (
                <option key={i.symbol} value={i.symbol}>
                  {i.symbol} — {i.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Condition</label>
            <div className="grid grid-cols-2 gap-1.5">
              {(["above", "below"] as const).map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setCondition(c)}
                  className={`btn ${condition === c ? "btn-primary" : ""}`}
                >
                  {c === "above" ? "▲ Rises above" : "▼ Falls below"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Target price</label>
            <input
              className="input mono"
              type="number"
              step="any"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder={live[instrument]?.price ? String(live[instrument].price) : "0.00"}
              required
            />
            {live[instrument]?.price ? (
              <button
                type="button"
                className="text-[10.5px] text-[#a5b4fc] mt-1"
                onClick={() => setTargetPrice(String(live[instrument].price))}
              >
                use live price {live[instrument].price}
              </button>
            ) : null}
          </div>
          <div>
            <label className="label">Note (optional)</label>
            <input
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. breakout continuation level"
            />
          </div>
          {error ? <div className="text-[11.5px] text-[var(--down)]">{error}</div> : null}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? "Arming…" : "Arm alert"}
          </button>
        </form>
      </div>
    </div>
  );
}

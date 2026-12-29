import type { Candle } from "@/lib/market";
import type { EquityPoint } from "@/lib/stats";

export function Sparkline({
  candles,
  width = 120,
  height = 34,
  positive = true,
}: {
  candles: Candle[];
  width?: number;
  height?: number;
  positive?: boolean;
}) {
  if (!candles.length) return <svg width={width} height={height} />;
  const closes = candles.map((c) => c.c);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const pts = closes.map((c, i) => {
    const x = (i / (closes.length - 1 || 1)) * width;
    const y = height - ((c - min) / span) * (height - 4) - 2;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const color = positive ? "#34d399" : "#fb7185";
  const id = `sp-${positive ? "u" : "d"}-${Math.round(min * 100)}-${closes.length}`;
  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${height} ${pts.join(" ")} ${width},${height}`} fill={`url(#${id})`} />
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function EquityCurve({
  points,
  height = 220,
  currency = "USD",
}: {
  points: EquityPoint[];
  height?: number;
  currency?: string;
}) {
  const width = 720;
  const pad = { top: 14, right: 12, bottom: 22, left: 46 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const values = points.map((p) => p.equity);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => pad.left + (i / (points.length - 1 || 1)) * innerW;
  const y = (v: number) => pad.top + innerH - ((v - min) / span) * innerH;
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.equity).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${(pad.top + innerH).toFixed(1)} L${pad.left},${(
    pad.top + innerH
  ).toFixed(1)} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => min + span * f);
  const positive = values[values.length - 1] >= values[0];

  if (points.length < 2) {
    return (
      <div
        className="flex items-center justify-center text-xs text-[var(--muted)]"
        style={{ height }}
      >
        Log at least two closed trades to draw your equity curve.
      </div>
    );
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id="eq-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={positive ? "#34d399" : "#fb7185"} stopOpacity="0.28" />
          <stop offset="100%" stopColor={positive ? "#34d399" : "#fb7185"} stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t, i) => (
        <g key={i}>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={y(t)}
            y2={y(t)}
            stroke="rgba(255,255,255,0.06)"
            strokeDasharray="3 4"
          />
          <text x={4} y={y(t) + 3} fill="#6b7891" fontSize="9" className="mono">
            {Math.round(t).toLocaleString("en-US")}
          </text>
        </g>
      ))}
      <path d={area} fill="url(#eq-fill)" />
      <path d={line} fill="none" stroke={positive ? "#34d399" : "#fb7185"} strokeWidth="2" />
      <circle
        cx={x(points.length - 1)}
        cy={y(values[values.length - 1])}
        r="3.5"
        fill={positive ? "#34d399" : "#fb7185"}
      />
      <text x={pad.left} y={height - 6} fill="#6b7891" fontSize="9">
        {points[0].date}
      </text>
      <text x={width - pad.right} y={height - 6} fill="#6b7891" fontSize="9" textAnchor="end">
        {points[points.length - 1].date} · {currency}
      </text>
    </svg>
  );
}

export function CandleChart({
  candles,
  symbol,
  digits = 2,
  height = 320,
}: {
  candles: Candle[];
  symbol: string;
  digits?: number;
  height?: number;
}) {
  const width = 900;
  const pad = { top: 16, right: 58, bottom: 22, left: 8 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  if (candles.length < 2) {
    return (
      <div className="flex items-center justify-center text-xs text-[var(--muted)]" style={{ height }}>
        Waiting for market data…
      </div>
    );
  }
  const highs = candles.map((c) => c.h);
  const lows = candles.map((c) => c.l);
  const max = Math.max(...highs);
  const min = Math.min(...lows);
  const span = max - min || 1;
  const y = (v: number) => pad.top + innerH - ((v - min) / span) * innerH;
  const step = innerW / candles.length;
  const bodyW = Math.max(1.6, step * 0.62);
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => min + span * f);
  const last = candles[candles.length - 1];
  const lastUp = last.c >= last.o;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={y(t)}
            y2={y(t)}
            stroke="rgba(255,255,255,0.05)"
          />
          <text x={width - pad.right + 6} y={y(t) + 3} fill="#6b7891" fontSize="9" className="mono">
            {t.toFixed(digits)}
          </text>
        </g>
      ))}
      {candles.map((c, i) => {
        const up = c.c >= c.o;
        const color = up ? "#34d399" : "#fb7185";
        const cx = pad.left + i * step + step / 2;
        const bodyTop = y(Math.max(c.o, c.c));
        const bodyBottom = y(Math.min(c.o, c.c));
        return (
          <g key={c.t}>
            <line x1={cx} x2={cx} y1={y(c.h)} y2={y(c.l)} stroke={color} strokeWidth="1" opacity="0.8" />
            <rect
              x={cx - bodyW / 2}
              y={bodyTop}
              width={bodyW}
              height={Math.max(1, bodyBottom - bodyTop)}
              fill={color}
              opacity={up ? 0.9 : 0.85}
              rx="0.6"
            />
          </g>
        );
      })}
      <line
        x1={pad.left}
        x2={width - pad.right}
        y1={y(last.c)}
        y2={y(last.c)}
        stroke={lastUp ? "#34d399" : "#fb7185"}
        strokeDasharray="4 4"
        opacity="0.7"
      />
      <rect
        x={width - pad.right + 2}
        y={y(last.c) - 8}
        width={pad.right - 6}
        height={16}
        rx="4"
        fill={lastUp ? "#065f46" : "#881337"}
      />
      <text
        x={width - pad.right + 6}
        y={y(last.c) + 3.5}
        fill="#fff"
        fontSize="9.5"
        className="mono"
      >
        {last.c.toFixed(digits)}
      </text>
      <text x={pad.left} y={height - 6} fill="#6b7891" fontSize="9">
        {symbol} · 5m candles
      </text>
    </svg>
  );
}

export function PnlCalendar({
  daily,
  weeks = 10,
  currency = "USD",
}: {
  daily: Record<string, number>;
  weeks?: number;
  currency?: string;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const total = weeks * 7;
  const cells: Array<{ key: string; pnl: number; date: Date }> = [];
  for (let i = total - 1; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86400000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    cells.push({ key, pnl: daily[key] ?? 0, date: d });
  }
  const maxAbs = Math.max(1, ...cells.map((c) => Math.abs(c.pnl)));
  const traded = cells.filter((c) => c.pnl !== 0);

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto scroll-thin pb-1">
        <div className="grid grid-rows-7 gap-1 pr-1">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <div key={i} className="h-3.5 text-[8.5px] leading-[14px] text-[var(--muted)] w-2.5">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {cells.map((c) => {
            const ratio = Math.min(1, Math.abs(c.pnl) / maxAbs);
            const bg =
              c.pnl === 0
                ? "rgba(255,255,255,0.05)"
                : c.pnl > 0
                  ? `rgba(52,211,153,${0.18 + ratio * 0.72})`
                  : `rgba(251,113,133,${0.18 + ratio * 0.72})`;
            return (
              <div
                key={c.key}
                title={`${c.key} · ${c.pnl === 0 ? "no trades" : `${c.pnl > 0 ? "+" : ""}${c.pnl.toFixed(2)} ${currency}`}`}
                className="h-3.5 w-3.5 rounded-[3px] border border-white/5"
                style={{ background: bg }}
              />
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-between mt-2 text-[10px] text-[var(--muted)]">
        <span>
          {traded.length} trading days · {traded.filter((c) => c.pnl > 0).length} green /{" "}
          {traded.filter((c) => c.pnl < 0).length} red
        </span>
        <span className="flex items-center gap-1">
          loss
          <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: "rgba(251,113,133,0.75)" }} />
          <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: "rgba(255,255,255,0.06)" }} />
          <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: "rgba(52,211,153,0.75)" }} />
          win
        </span>
      </div>
    </div>
  );
}

export function BarList({
  rows,
  currency = "USD",
  max,
}: {
  rows: Array<{ key: string; pnl: number; trades: number; winRate: number }>;
  currency?: string;
  max?: number;
}) {
  const peak = max ?? Math.max(...rows.map((r) => Math.abs(r.pnl)), 1);
  return (
    <div className="space-y-2.5">
      {rows.map((r) => {
        const positive = r.pnl >= 0;
        const width = Math.max(3, (Math.abs(r.pnl) / peak) * 100);
        return (
          <div key={r.key} className="flex items-center gap-3">
            <div className="w-20 shrink-0 text-[11px] text-[var(--muted)] truncate">{r.key}</div>
            <div className="flex-1 h-2.5 rounded-full bg-white/5 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${width}%`,
                  background: positive
                    ? "linear-gradient(90deg,#059669,#34d399)"
                    : "linear-gradient(90deg,#be123c,#fb7185)",
                }}
              />
            </div>
            <div
              className={`mono w-20 text-right text-[11px] font-semibold ${
                positive ? "text-[var(--up)]" : "text-[var(--down)]"
              }`}
            >
              {positive ? "+" : "−"}
              {Math.abs(r.pnl).toLocaleString("en-US", { maximumFractionDigits: 0 })}
            </div>
            <div className="mono w-10 text-right text-[10px] text-[var(--muted)]">
              {r.trades}t
            </div>
          </div>
        );
      })}
      {!rows.length ? (
        <div className="text-xs text-[var(--muted)] py-4 text-center">No data yet ({currency}).</div>
      ) : null}
    </div>
  );
}

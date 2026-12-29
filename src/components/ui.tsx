import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  strong = false,
}: {
  children: ReactNode;
  className?: string;
  strong?: boolean;
}) {
  return <div className={`${strong ? "card-strong" : "card"} ${className}`}>{children}</div>;
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
      <div>
        <h2 className="text-[15px] font-semibold tracking-tight text-white">{title}</h2>
        {subtitle ? <p className="text-xs text-[var(--muted)] mt-0.5">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "up" | "down" | "neutral" | "brand";
  icon?: ReactNode;
}) {
  const toneClass =
    tone === "up"
      ? "text-[var(--up)]"
      : tone === "down"
        ? "text-[var(--down)]"
        : tone === "brand"
          ? "text-[#a5b4fc]"
          : "text-white";
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] font-semibold">
          {label}
        </span>
        {icon ? <span className="text-[var(--muted)]">{icon}</span> : null}
      </div>
      <div className={`mono text-[22px] font-semibold mt-2 ${toneClass}`}>{value}</div>
      {hint ? <div className="text-[11px] text-[var(--muted)] mt-1">{hint}</div> : null}
    </Card>
  );
}

export function Progress({
  value,
  tone = "brand",
  height = 7,
}: {
  value: number;
  tone?: "up" | "down" | "brand";
  height?: number;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const bg =
    tone === "up"
      ? "linear-gradient(90deg,#10b981,#34d399)"
      : tone === "down"
        ? "linear-gradient(90deg,#e11d48,#fb7185)"
        : "linear-gradient(90deg,#6366f1,#22d3ee)";
  return (
    <div
      className="w-full rounded-full overflow-hidden"
      style={{ height, background: "rgba(255,255,255,0.08)" }}
    >
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${clamped}%`, background: bg }}
      />
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-10 px-4">
      <div className="text-2xl mb-2">📓</div>
      <div className="text-sm font-semibold text-white">{title}</div>
      <p className="text-xs text-[var(--muted)] mt-1 max-w-md mx-auto">{body}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "up" | "down" | "neutral" | "brand";
}) {
  const cls =
    tone === "up" ? "chip chip-up" : tone === "down" ? "chip chip-down" : tone === "brand" ? "chip chip-brand" : "chip";
  return <span className={cls}>{children}</span>;
}

export function Delta({ value, suffix = "%" }: { value: number; suffix?: string }) {
  const tone = value > 0 ? "text-[var(--up)]" : value < 0 ? "text-[var(--down)]" : "text-[var(--muted)]";
  return (
    <span className={`mono text-xs font-semibold ${tone}`}>
      {value > 0 ? "▲" : value < 0 ? "▼" : "•"} {Math.abs(value).toFixed(2)}
      {suffix}
    </span>
  );
}

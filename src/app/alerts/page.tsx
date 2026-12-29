import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import AppShell from "@/components/AppShell";
import AlertManager, { type AlertItem } from "@/components/AlertManager";
import { Card, SectionHeader, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { previewAlerts } from "@/lib/alerts";
import { INSTRUMENTS } from "@/lib/instruments";

export const dynamic = "force-dynamic";

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ instrument?: string }>;
}) {
  const user = await requireUser();
  const { instrument } = await searchParams;

  const rows = await db
    .select()
    .from(alerts)
    .where(eq(alerts.userId, user.id))
    .orderBy(desc(alerts.createdAt));

  let preview: Awaited<ReturnType<typeof previewAlerts>> = [];
  try {
    preview = await previewAlerts(user.id);
  } catch {
    preview = [];
  }

  const live: Record<string, { price: number; changePct: number }> = {};
  for (const p of preview) {
    live[p.alert.instrument] = { price: p.price, changePct: p.distancePct };
  }

  const items: AlertItem[] = rows.map((a) => ({
    id: a.id,
    instrument: a.instrument,
    condition: a.condition,
    targetPrice: a.targetPrice,
    note: a.note,
    isActive: a.isActive,
    isDaily: a.isDaily,
    triggeredAt: a.triggeredAt ? new Date(a.triggeredAt).toISOString() : null,
    triggeredPrice: a.triggeredPrice,
  }));

  const armed = items.filter((a) => a.isActive).length;
  const triggered = items.filter((a) => a.triggeredAt).length;
  const nearest = preview[0];

  return (
    <AppShell user={{ name: user.name, email: user.email, stage: user.stage }}>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">Daily price alerts</h1>
        <p className="text-[12.5px] text-[var(--muted)] mt-1">
          Arm levels on the active market and let TradeLedger watch them for you — checked against the
          live feed on every visit and on demand.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-4">
        <StatCard label="Armed alerts" value={String(armed)} hint={`${items.length} total`} />
        <StatCard label="Triggered" value={String(triggered)} tone={triggered ? "up" : "neutral"} hint="Stored with price + time" />
        <StatCard
          label="Nearest level"
          value={nearest ? nearest.alert.instrument : "—"}
          tone="brand"
          hint={nearest ? `${nearest.distancePct > 0 ? "+" : ""}${nearest.distancePct.toFixed(2)}% away` : "No armed alerts"}
        />
        <StatCard
          label="Live price"
          value={nearest ? String(nearest.price) : "—"}
          hint={nearest ? `target ${nearest.alert.targetPrice}` : "—"}
        />
      </div>

      {nearest ? (
        <Card className="p-3.5 mb-3">
          <SectionHeader
            title="Daily brief"
            subtitle="Closest level to the live market right now"
          />
          <div className="flex flex-wrap items-center gap-3 text-[12px]">
            <span className="chip chip-brand">{nearest.alert.instrument}</span>
            <span className="text-white">
              {nearest.alert.condition === "above" ? "watching for a break above" : "watching for a break below"}{" "}
              <span className="mono">{nearest.alert.targetPrice}</span>
            </span>
            <span className="text-[var(--muted)]">
              live <span className="mono text-white">{nearest.price}</span> ·{" "}
              {nearest.distancePct > 0 ? "+" : ""}
              {nearest.distancePct.toFixed(2)}% away
            </span>
            {nearest.alert.note ? <span className="text-[var(--muted)]">· {nearest.alert.note}</span> : null}
          </div>
        </Card>
      ) : null}

      <AlertManager
        alerts={items}
        live={live}
        defaultInstrument={instrument}
        instruments={INSTRUMENTS.map((i) => ({ symbol: i.symbol, name: i.name }))}
      />
    </AppShell>
  );
}

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { alerts, type PriceAlert } from "@/db/schema";
import { getQuotes } from "./market";
import { dayKey } from "./format";

export type AlertEvaluation = {
  alert: PriceAlert;
  price: number;
  triggered: boolean;
  distancePct: number;
};

export async function previewAlerts(userId: number): Promise<AlertEvaluation[]> {
  const rows = await db
    .select()
    .from(alerts)
    .where(and(eq(alerts.userId, userId), eq(alerts.isActive, true)));

  if (!rows.length) return [];

  const quotes = await getQuotes(rows.map((r) => r.instrument));
  const results: AlertEvaluation[] = [];

  for (const alert of rows) {
    const quote = quotes[alert.instrument];
    if (!quote) continue;
    const price = quote.price;
    const hit =
      alert.condition === "below" ? price <= alert.targetPrice : price >= alert.targetPrice;
    results.push({
      alert,
      price,
      triggered: hit,
      distancePct: ((alert.targetPrice - price) / price) * 100,
    });
  }

  return results.sort((a, b) => Math.abs(a.distancePct) - Math.abs(b.distancePct));
}

export async function evaluateAlerts(userId: number): Promise<AlertEvaluation[]> {
  const results = await previewAlerts(userId);

  for (const result of results) {
    const alert = result.alert;
    if (!result.triggered) continue;
    const alreadyToday =
      alert.triggeredAt !== null && dayKey(alert.triggeredAt) === dayKey(new Date());
    if (alert.isDaily && alreadyToday) continue;
    await db
      .update(alerts)
      .set({
        triggeredAt: new Date(),
        triggeredPrice: result.price,
        isActive: alert.isDaily,
      })
      .where(eq(alerts.id, alert.id));
    result.alert = {
      ...alert,
      triggeredAt: new Date(),
      triggeredPrice: result.price,
    };
  }

  return results;
}

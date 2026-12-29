import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { trades } from "@/db/schema";
import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const rows = await db
    .select()
    .from(trades)
    .where(eq(trades.userId, user.id))
    .orderBy(desc(trades.openedAt));

  const header = [
    "ticket",
    "instrument",
    "asset_class",
    "direction",
    "lot_size",
    "entry_price",
    "exit_price",
    "stop_loss",
    "take_profit",
    "commission",
    "swap",
    "pnl",
    "r_multiple",
    "status",
    "opened_at",
    "closed_at",
    "strategy",
    "emotion",
    "confidence",
    "tags",
    "source",
    "notes",
  ];

  const lines = [header.join(",")];
  for (const t of rows) {
    lines.push(
      [
        t.ticket,
        t.instrument,
        t.assetClass,
        t.direction,
        t.lotSize,
        t.entryPrice,
        t.exitPrice,
        t.stopLoss,
        t.takeProfit,
        t.commission,
        t.swap,
        t.pnl,
        t.rMultiple,
        t.status,
        t.openedAt ? new Date(t.openedAt).toISOString() : "",
        t.closedAt ? new Date(t.closedAt).toISOString() : "",
        t.strategy,
        t.emotion,
        t.confidence,
        (t.tags ?? []).join("|"),
        t.source,
        t.notes,
      ]
        .map(csvCell)
        .join(","),
    );
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tradeledger-journal-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}

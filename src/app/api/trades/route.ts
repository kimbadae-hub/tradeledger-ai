import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { trades } from "@/db/schema";
import { badRequest, getCurrentUser, unauthorized } from "@/lib/auth";
import { parseTradeInput, tradeValues } from "@/lib/trades";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const rows = await db
    .select()
    .from(trades)
    .where(eq(trades.userId, user.id))
    .orderBy(desc(trades.openedAt))
    .limit(500);
  return Response.json({ trades: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = await req.json().catch(() => null);
  const parsed = parseTradeInput(body);
  if (!parsed.ok) return badRequest(parsed.error);

  const [row] = await db
    .insert(trades)
    .values(tradeValues(parsed.value, user.id))
    .returning();
  return Response.json({ ok: true, trade: row }, { status: 201 });
}

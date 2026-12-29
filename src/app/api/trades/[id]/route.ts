import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { trades } from "@/db/schema";
import { badRequest, getCurrentUser, unauthorized } from "@/lib/auth";
import { parseTradeInput, tradeValues } from "@/lib/trades";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const tradeId = Number(id);
  if (!Number.isFinite(tradeId)) return badRequest("Invalid trade id");

  const body = await req.json().catch(() => null);
  const parsed = parseTradeInput(body);
  if (!parsed.ok) return badRequest(parsed.error);

  const [row] = await db
    .update(trades)
    .set(tradeValues(parsed.value, user.id))
    .where(and(eq(trades.id, tradeId), eq(trades.userId, user.id)))
    .returning();
  if (!row) return Response.json({ error: "Trade not found" }, { status: 404 });
  return Response.json({ ok: true, trade: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const tradeId = Number(id);
  if (!Number.isFinite(tradeId)) return badRequest("Invalid trade id");
  await db.delete(trades).where(and(eq(trades.id, tradeId), eq(trades.userId, user.id)));
  return Response.json({ ok: true });
}

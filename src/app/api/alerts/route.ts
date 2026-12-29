import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { badRequest, getCurrentUser, unauthorized } from "@/lib/auth";
import { findInstrument } from "@/lib/instruments";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const rows = await db
    .select()
    .from(alerts)
    .where(eq(alerts.userId, user.id))
    .orderBy(desc(alerts.createdAt));
  return Response.json({ alerts: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | { instrument?: string; condition?: string; targetPrice?: number | string; note?: string; isDaily?: boolean }
    | null;
  const instrument = findInstrument(body?.instrument ?? "")?.symbol;
  if (!instrument) return badRequest("Pick a valid instrument");
  const targetPrice = Number(body?.targetPrice);
  if (!Number.isFinite(targetPrice) || targetPrice <= 0) return badRequest("Target price must be a positive number");
  const condition = body?.condition === "below" ? "below" : "above";

  const [row] = await db
    .insert(alerts)
    .values({
      userId: user.id,
      instrument,
      condition,
      targetPrice,
      note: (body?.note ?? "").trim() || null,
      isDaily: body?.isDaily !== false,
    })
    .returning();
  return Response.json({ ok: true, alert: row }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | { id?: number; isActive?: boolean; targetPrice?: number; note?: string }
    | null;
  if (!body?.id) return badRequest("Alert id is required");
  const patch: Record<string, unknown> = {};
  if (typeof body.isActive === "boolean") {
    patch.isActive = body.isActive;
    if (body.isActive) {
      patch.triggeredAt = null;
      patch.triggeredPrice = null;
    }
  }
  if (typeof body.targetPrice === "number" && body.targetPrice > 0) patch.targetPrice = body.targetPrice;
  if (typeof body.note === "string") patch.note = body.note.trim() || null;
  if (!Object.keys(patch).length) return badRequest("Nothing to update");

  const [row] = await db
    .update(alerts)
    .set(patch)
    .where(and(eq(alerts.id, Number(body.id)), eq(alerts.userId, user.id)))
    .returning();
  if (!row) return Response.json({ error: "Alert not found" }, { status: 404 });
  return Response.json({ ok: true, alert: row });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isFinite(id)) return badRequest("Alert id is required");
  await db.delete(alerts).where(and(eq(alerts.id, id), eq(alerts.userId, user.id)));
  return Response.json({ ok: true });
}

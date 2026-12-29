import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { rules } from "@/db/schema";
import { badRequest, getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const rows = await db
    .select()
    .from(rules)
    .where(eq(rules.userId, user.id))
    .orderBy(desc(rules.createdAt));
  return Response.json({ rules: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | { title?: string; category?: string; description?: string }
    | null;
  const title = (body?.title ?? "").trim();
  if (title.length < 3) return badRequest("Rule title must be at least 3 characters");

  const [row] = await db
    .insert(rules)
    .values({
      userId: user.id,
      title,
      category: (body?.category ?? "risk").trim() || "risk",
      description: (body?.description ?? "").trim() || null,
    })
    .returning();
  return Response.json({ ok: true, rule: row }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | { id?: number; isActive?: boolean; title?: string; description?: string }
    | null;
  if (!body?.id) return badRequest("Rule id is required");
  const patch: Record<string, unknown> = {};
  if (typeof body.isActive === "boolean") patch.isActive = body.isActive;
  if (typeof body.title === "string" && body.title.trim().length >= 3) patch.title = body.title.trim();
  if (typeof body.description === "string") patch.description = body.description.trim() || null;
  if (!Object.keys(patch).length) return badRequest("Nothing to update");

  const [row] = await db
    .update(rules)
    .set(patch)
    .where(and(eq(rules.id, Number(body.id)), eq(rules.userId, user.id)))
    .returning();
  if (!row) return Response.json({ error: "Rule not found" }, { status: 404 });
  return Response.json({ ok: true, rule: row });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isFinite(id)) return badRequest("Rule id is required");
  await db.delete(rules).where(and(eq(rules.id, id), eq(rules.userId, user.id)));
  return Response.json({ ok: true });
}

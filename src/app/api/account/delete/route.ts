import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { destroySession, getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const body = (await req.json().catch(() => null)) as { confirm?: string } | null;
  if (body?.confirm !== "DELETE") {
    return Response.json(
      { error: 'Send { "confirm": "DELETE" } to permanently delete your account.' },
      { status: 400 },
    );
  }

  await db.delete(users).where(eq(users.id, user.id));
  await destroySession();
  return Response.json({ ok: true });
}

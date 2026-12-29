import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { badRequest, createSession, hashPassword, newBridgeToken } from "@/lib/auth";
import { seedDemoData } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | { name?: string; email?: string; password?: string }
    | null;
  if (!body) return badRequest("Invalid request body");

  const email = (body.email ?? "").trim().toLowerCase();
  const name = (body.name ?? "").trim();
  const password = body.password ?? "";

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return badRequest("Enter a valid email address");
  if (password.length < 8) return badRequest("Password must be at least 8 characters");
  if (name.length < 2) return badRequest("Enter your name");

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) return badRequest("An account with that email already exists");

  const [user] = await db
    .insert(users)
    .values({
      email,
      name,
      passwordHash: hashPassword(password),
      bridgeToken: newBridgeToken(),
    })
    .returning();

  await createSession(user.id);
  await seedDemoData(user.id);

  return Response.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, stage: user.stage },
  });
}

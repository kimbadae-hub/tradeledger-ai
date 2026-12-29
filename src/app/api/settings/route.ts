import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { badRequest, getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | {
        name?: string;
        accountBalance?: number;
        riskPerTrade?: number;
        currency?: string;
        timezone?: string;
      }
    | null;
  if (!body) return badRequest("Invalid request body");

  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim().length >= 2) patch.name = body.name.trim();
  if (typeof body.accountBalance === "number" && body.accountBalance > 0) {
    patch.accountBalance = body.accountBalance;
  }
  if (typeof body.riskPerTrade === "number" && body.riskPerTrade > 0 && body.riskPerTrade <= 20) {
    patch.riskPerTrade = body.riskPerTrade;
  }
  if (typeof body.currency === "string" && body.currency.length === 3) patch.currency = body.currency;
  if (typeof body.timezone === "string" && body.timezone.length > 2) patch.timezone = body.timezone;
  if (!Object.keys(patch).length) return badRequest("Nothing to update");

  const [row] = await db.update(users).set(patch).where(eq(users.id, user.id)).returning();
  return Response.json({ ok: true, user: { name: row.name, accountBalance: row.accountBalance } });
}

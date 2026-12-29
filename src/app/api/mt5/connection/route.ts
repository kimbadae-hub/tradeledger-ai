import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { badRequest, getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | { login?: string; server?: string; password?: string; disconnect?: boolean }
    | null;
  if (!body) return badRequest("Invalid request body");

  if (body.disconnect) {
    await db
      .update(users)
      .set({ mt5Status: "disconnected", mt5Login: null, mt5Server: null, mt5Password: null })
      .where(eq(users.id, user.id));
    return Response.json({ ok: true, status: "disconnected" });
  }

  const login = (body.login ?? "").trim();
  const server = (body.server ?? "").trim();
  const password = (body.password ?? "").trim();
  if (!/^\d{5,12}$/.test(login)) return badRequest("MT5 login must be a numeric account number");
  if (server.length < 3) return badRequest("Enter your broker server name (e.g. ICMarkets-Live12)");
  if (password.length < 4) return badRequest("Enter your MT5 investor (read-only) password");

  await db
    .update(users)
    .set({
      mt5Login: login,
      mt5Server: server,
      mt5Password: password,
      mt5Status: "connected",
    })
    .where(eq(users.id, user.id));

  return Response.json({ ok: true, status: "connected" });
}

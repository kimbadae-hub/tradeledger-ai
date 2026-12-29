import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aiMessages, rules, trades } from "@/db/schema";
import { getCurrentUser, unauthorized, badRequest } from "@/lib/auth";
import { buildLocalReply, callOpenAI, type AiContext } from "@/lib/ai";
import { computeStats } from "@/lib/stats";

export const dynamic = "force-dynamic";
// Keep within Vercel Hobby function limits; the local parsing engine is the
// primary path, so a slow cloud model call degrades gracefully.
export const maxDuration = 10;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const body = (await req.json().catch(() => null)) as
    | { message?: string; history?: Array<{ role: "user" | "assistant"; content: string }> }
    | null;
  const message = (body?.message ?? "").trim();
  if (!message) return badRequest("Message is required");

  const [userTrades, userRules] = await Promise.all([
    db.select().from(trades).where(eq(trades.userId, user.id)).orderBy(desc(trades.openedAt)).limit(400),
    db.select().from(rules).where(eq(rules.userId, user.id)),
  ]);

  const stats = computeStats(userTrades, userRules, user.accountBalance);
  const ctx: AiContext = {
    userName: user.name,
    stage: user.stage,
    stats,
    rules: userRules,
    trades: userTrades,
  };

  const history = (body?.history ?? []).slice(-8);
  const llm = await callOpenAI([...history, { role: "user", content: message }], ctx);
  const result = llm ?? buildLocalReply(message, ctx);

  await db.insert(aiMessages).values([
    { userId: user.id, role: "user", content: message, meta: null },
    {
      userId: user.id,
      role: "assistant",
      content: result.reply,
      meta: result.draft ? { draft: result.draft, engine: result.engine } : { engine: result.engine },
    },
  ]);

  return Response.json({
    ok: true,
    reply: result.reply,
    draft: result.draft,
    engine: result.engine,
  });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const rows = await db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.userId, user.id))
    .orderBy(desc(aiMessages.createdAt))
    .limit(40);
  return Response.json({ messages: rows.reverse() });
}

import { getCurrentUser, unauthorized } from "@/lib/auth";
import { evaluateAlerts } from "@/lib/alerts";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const results = await evaluateAlerts(user.id);
  return Response.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    triggered: results.filter((r) => r.triggered).length,
    results,
  });
}

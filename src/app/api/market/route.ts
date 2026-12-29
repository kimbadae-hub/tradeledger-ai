import { getQuote, getQuotes } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const single = url.searchParams.get("symbol");
  const multi = url.searchParams.get("symbols");

  if (multi) {
    const symbols = multi.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 24);
    const quotes = await getQuotes(symbols);
    return Response.json({ quotes, source: Object.values(quotes)[0]?.source ?? "simulated" });
  }

  if (single) {
    const quote = await getQuote(single);
    return Response.json({ quote });
  }

  return Response.json({ error: "symbol or symbols query param required" }, { status: 400 });
}

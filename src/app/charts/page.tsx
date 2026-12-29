import AppShell from "@/components/AppShell";
import ChartExplorer from "@/components/ChartExplorer";
import { requireUser } from "@/lib/auth";
import { CHART_WATCHLIST, getQuotes, type Quote } from "@/lib/market";
import { INSTRUMENTS } from "@/lib/instruments";

export const dynamic = "force-dynamic";

export default async function ChartsPage() {
  const user = await requireUser();
  let quotes: Record<string, Quote> = {};
  try {
    quotes = await getQuotes(CHART_WATCHLIST);
  } catch {
    quotes = {};
  }

  return (
    <AppShell user={{ name: user.name, email: user.email, stage: user.stage }}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Live market charts</h1>
          <p className="text-[12.5px] text-[var(--muted)] mt-1">
            Follow the active market: 5-minute candles for gold, FX majors, indices and crypto.
          </p>
        </div>
        <span className="chip chip-up">
          <span className="live-dot" /> streaming
        </span>
      </div>

      <ChartExplorer
        initialQuotes={quotes}
        watchlist={CHART_WATCHLIST}
        instruments={INSTRUMENTS.map((i) => ({
          symbol: i.symbol,
          name: i.name,
          assetClass: i.assetClass,
        }))}
      />
    </AppShell>
  );
}

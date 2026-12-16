import { NextResponse } from "next/server";
import { getDashboard, rankNarratives } from "@/lib/data";

export const revalidate = 300;

// Today's top picks with their prices: the daily track-record job saves this.
export async function GET() {
  const d = await getDashboard();
  const byId = new Map(d.coins.map((c) => [c.id, c]));
  const nod = rankNarratives(d.narratives, d.news)[0];
  const at = new Date().toISOString();
  return NextResponse.json({
    date: at.slice(0, 10),
    at,
    sol: d.market.sol?.price ?? null,
    narrative: nod?.label ?? null,
    picks: d.picks
      .map((p) => {
        const c = byId.get(p.coinId);
        return c ? { coinId: c.id, symbol: c.symbol.toUpperCase(), name: c.name, image: c.image, call: p.call, conviction: p.conviction, price: c.price } : null;
      })
      .filter(Boolean),
  });
}

import { NextRequest, NextResponse } from "next/server";
import { cg } from "@/lib/coingecko";

// Live prices for the ticker and price cells. Cached for 20s, so however many
// visitors poll, CoinGecko sees about 3 calls a minute per set of coins.
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9-]{1,80}$/.test(s))
    .slice(0, 80)
    .sort();
  if (!ids.length) return NextResponse.json({});
  const data = await cg<Record<string, { usd: number; usd_24h_change?: number; usd_24h_vol?: number; last_updated_at?: number }>>(
    `/simple/price?ids=${ids.join(",")}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_last_updated_at=true`,
    20,
  );
  const out: Record<string, { price: number; change24h: number | null; volume24h: number | null; updatedAt: number | null }> = {};
  for (const [id, v] of Object.entries(data ?? {})) {
    out[id] = { price: v.usd, change24h: v.usd_24h_change ?? null, volume24h: v.usd_24h_vol ?? null, updatedAt: v.last_updated_at ? v.last_updated_at * 1000 : null };
  }
  return NextResponse.json(out, { headers: { "cache-control": "public, s-maxage=20, stale-while-revalidate=40" } });
}

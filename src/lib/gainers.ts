// Market-wide top gainers: CoinGecko's full Solana Meme and Solana Ecosystem lists (top 250 each by volume),
// not just the coins on the board. A volume and market cap floor keeps dust and rugs out.

import { cg } from "./coingecko";

type Row = {
  id: string; symbol: string; name: string; image: string | null;
  current_price: number; market_cap: number | null; total_volume: number | null;
  price_change_percentage_24h: number | null;
};

export type Gainer = { id: string; symbol: string; name: string; image: string | null; price: number; change24h: number; volume24h: number; marketCap: number };
export type Gainers = { memes: Gainer[]; solana: Gainer[]; scanned: { memes: number; solana: number }; minVolume: number; minMcap: number };

export const MIN_VOLUME = 100_000;
export const MIN_MCAP = 500_000;
const STABLE = /^(usdc|usdt|pyusd|usds|usde|dai|fdusd|usdg|eurc|usd1|susd|ausd)$/i;

const top = (rows: Row[] | null, n = 12): Gainer[] =>
  (rows ?? [])
    .filter((r) => r && r.price_change_percentage_24h != null && r.price_change_percentage_24h > 0 && (r.total_volume ?? 0) >= MIN_VOLUME && (r.market_cap ?? 0) >= MIN_MCAP && !STABLE.test(r.symbol))
    .sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0))
    .slice(0, n)
    .map((r) => ({ id: r.id, symbol: r.symbol.toUpperCase(), name: r.name, image: r.image, price: r.current_price, change24h: r.price_change_percentage_24h as number, volume24h: r.total_volume ?? 0, marketCap: r.market_cap ?? 0 }));

export async function getGainers(): Promise<Gainers> {
  const [memes, solana] = await Promise.all([
    cg<Row[]>(`/coins/markets?vs_currency=usd&category=solana-meme-coins&order=volume_desc&per_page=250&page=1`, 180),
    cg<Row[]>(`/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=250&page=1`, 180),
  ]);
  return { memes: top(memes), solana: top(solana), scanned: { memes: memes?.length ?? 0, solana: solana?.length ?? 0 }, minVolume: MIN_VOLUME, minMcap: MIN_MCAP };
}

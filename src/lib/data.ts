import { cg, hasKey, pool } from "./coingecko";
import { NARRATIVES, SOLANA_MEME_CATEGORY, TOKENIZED_STOCK_CATEGORY, narrativeByKey } from "./narratives";
import { pct, usd } from "./format";
import type { Research, Alert, Coin, Dashboard, Market, NarrativeStat, NewsSummary, Onchain, Pick, Pillar, Signal, Thesis } from "./types";
import { getNews } from "./news";

// ---------- CoinGecko response shapes (only the fields we use) ----------
type MarketRow = {
  id: string; symbol: string; name: string; image: string | null;
  current_price: number; market_cap: number; total_volume: number;
  price_change_percentage_1h_in_currency?: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_24h?: number | null;
  sparkline_in_7d?: { price: number[] };
};
type CategoryRow = { id: string; name: string; market_cap: number | null; market_cap_change_24h: number | null; volume_24h: number | null };
type Trending = { coins: { item: { id: string; score: number } }[] };
type GlobalResp = { data: { market_cap_change_percentage_24h_usd: number; fear_and_greed_index?: { value: number; sentiment: string } } };
type CoinDetail = {
  platforms?: Record<string, string>;
  sentiment_votes_up_percentage?: number | null;
  sentiment_votes_down_percentage?: number | null;
  watchlist_portfolio_users?: number | null;
};
type JsonApi<A> = { data: { id: string; type: string; attributes: A; relationships?: Record<string, { data: { id: string; type: string } | { id: string; type: string }[] }> }[]; included?: { id: string; type: string; attributes: Record<string, unknown> }[] };
type TokenAttrs = { address: string; total_reserve_in_usd: string | null; volume_usd?: { h24?: string | null } };
type PoolAttrs = {
  name?: string; pool_created_at?: string; reserve_in_usd?: string;
  transactions?: { h24?: { buys?: number; sells?: number; buyers?: number; sellers?: number } };
};

const UNIVERSE_SIZE = 36;
const DETAIL_SIZE = 30; // coins we fetch full detail for (mint address, sentiment, watchlist)
const BREAKOUT_SLOTS = 6; // extra coins from outside the top 36 by volume
const BREAKOUT_MIN_MOVE = 15; // % in 24h
const BREAKOUT_MIN_VOLUME = 250_000;
const BREAKOUT_MIN_MCAP = 1_000_000;

// ---------- helpers ----------
const n = (v: unknown): number | null => {
  const x = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return isFinite(x) ? x : null;
};
const clamp = (v: number) => Math.max(0, Math.min(100, v));
const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x != null && isFinite(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

/** Rank-based percentile (0..100) of each value against the others; nulls stay null. */
function percentiles(values: (number | null)[]): (number | null)[] {
  const present = values.filter((v): v is number => v != null).sort((a, b) => a - b);
  if (present.length < 2) return values.map((v) => (v == null ? null : 50));
  return values.map((v) => {
    if (v == null) return null;
    let below = 0;
    for (const p of present) if (p < v) below++;
    return (below / (present.length - 1)) * 100;
  });
}

function rebase(series: number[], points = 28): number[] {
  if (!series.length || !series[0]) return [];
  const step = Math.max(1, Math.floor(series.length / points));
  const out: number[] = [];
  for (let i = 0; i < series.length; i += step) out.push((series[i] / series[0]) * 100);
  out.push((series[series.length - 1] / series[0]) * 100);
  return out;
}

// ---------- main loader ----------
export async function getDashboard(): Promise<Dashboard> {
  const [markets, trending, categories, globalResp, sol, stocks] = await Promise.all([
    cg<MarketRow[]>(`/coins/markets?vs_currency=usd&category=${SOLANA_MEME_CATEGORY}&order=volume_desc&per_page=250&page=1&sparkline=true&price_change_percentage=1h,24h,7d`),
    cg<Trending>(`/search/trending`),
    cg<CategoryRow[]>(`/coins/categories`, 600),
    cg<GlobalResp>(`/global`),
    cg<Record<string, { usd: number; usd_24h_change: number }>>(`/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true`),
    cg<MarketRow[]>(`/coins/markets?vs_currency=usd&category=${TOKENIZED_STOCK_CATEGORY}&order=market_cap_desc&per_page=20&page=1`, 600),
  ]);

  const all = (markets ?? []).filter((m) => m && m.id);
  // Universe: the most traded Solana memes, plus breakouts from further down the list, so a small cap
  // pumping on real volume (or trending on CoinGecko) is scored too, not just the volume leaders.
  const trendingIds = new Set((trending?.coins ?? []).map((t) => t.item.id));
  const core = all.slice(0, UNIVERSE_SIZE);
  const coreIds = new Set(core.map((r) => r.id));
  const breakouts = all
    .filter((r) => !coreIds.has(r.id) && (r.total_volume ?? 0) >= BREAKOUT_MIN_VOLUME && (r.market_cap ?? 0) >= BREAKOUT_MIN_MCAP)
    .filter((r) => (r.price_change_percentage_24h_in_currency ?? 0) >= BREAKOUT_MIN_MOVE || trendingIds.has(r.id))
    .sort((a, b) => (b.price_change_percentage_24h_in_currency ?? 0) - (a.price_change_percentage_24h_in_currency ?? 0))
    .slice(0, BREAKOUT_SLOTS);
  // Breakouts go first in detail and onchain lookups (those are capped), then the volume leaders.
  const rows = [...breakouts, ...core];
  const breakoutIds = new Set(breakouts.map((r) => r.id));

  // Narrative membership: one call per narrative category, intersected with our universe.
  const universeIds = new Set(rows.map((r) => r.id));
  const membership = await pool(NARRATIVES, 3, async (nar) => {
    const list = await cg<{ id: string }[]>(`/coins/markets?vs_currency=usd&category=${nar.categoryId}&order=volume_desc&per_page=250&page=1`, 1800);
    return new Set((list ?? []).map((c) => c.id).filter((id) => universeIds.has(id)));
  });

  // Coin detail for the top coins: Solana mint address, sentiment votes, watchlist count.
  const details = await pool(rows.slice(0, DETAIL_SIZE), 4, (r) =>
    cg<CoinDetail>(`/coins/${r.id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false`, 21600),
  );
  const detailById = new Map(rows.slice(0, DETAIL_SIZE).map((r, i) => [r.id, details[i]]));

  // Onchain Solana data (needs an API key): liquidity, DEX volume, buys/sells, trending pools.
  const mints = rows.map((r) => detailById.get(r.id)?.platforms?.solana).filter((m): m is string => !!m);
  const onchainByMint = new Map<string, Onchain>();
  const trendingPoolMints = new Set<string>();
  if (hasKey && mints.length) {
    const [tokens, tpools] = await Promise.all([
      cg<JsonApi<TokenAttrs>>(`/onchain/networks/solana/tokens/multi/${mints.slice(0, 30).join(",")}?include=top_pools`),
      cg<JsonApi<{ name?: string }>>(`/onchain/networks/solana/trending_pools?include=base_token&page=1`),
    ]);
    const poolsById = new Map((tokens?.included ?? []).filter((x) => x.type === "pool").map((p) => [p.id, p.attributes as PoolAttrs]));
    for (const t of tokens?.data ?? []) {
      const rel = t.relationships?.top_pools?.data;
      const firstPoolId = Array.isArray(rel) ? rel[0]?.id : rel?.id;
      const p = firstPoolId ? poolsById.get(firstPoolId) : undefined;
      const tx = p?.transactions?.h24;
      onchainByMint.set(t.attributes.address, {
        liquidityUsd: n(t.attributes.total_reserve_in_usd),
        dexVolume24h: n(t.attributes.volume_usd?.h24),
        buys24h: tx?.buys ?? null,
        sells24h: tx?.sells ?? null,
        buyers24h: tx?.buyers ?? null,
        sellers24h: tx?.sellers ?? null,
        poolName: p?.name ?? null,
        poolCreatedAt: p?.pool_created_at ?? null,
      });
    }
    for (const p of tpools?.data ?? []) {
      const base = p.relationships?.base_token?.data;
      const id = Array.isArray(base) ? base[0]?.id : base?.id; // "solana_<mint>"
      if (id) trendingPoolMints.add(id.replace(/^solana_/, ""));
    }
  }

  // ---------- market context ----------
  const catById = new Map((categories ?? []).map((c) => [c.id, c]));
  const memeCat = catById.get(SOLANA_MEME_CATEGORY);
  const stockRows = (stocks ?? []).filter((s) => s && s.market_cap);
  const stockCap = stockRows.reduce((a, s) => a + s.market_cap, 0);
  const basketChange = stockCap
    ? stockRows.reduce((a, s) => a + (s.price_change_percentage_24h ?? 0) * s.market_cap, 0) / stockCap
    : null;
  const market: Market = {
    memeMarketCap: memeCat?.market_cap ?? null,
    memeMarketCapChange: memeCat?.market_cap_change_24h ?? null,
    memeVolume24h: memeCat?.volume_24h ?? null,
    globalMarketCapChange: globalResp?.data?.market_cap_change_percentage_24h_usd ?? null,
    fearGreed: globalResp?.data?.fear_and_greed_index
      ? { value: globalResp.data.fear_and_greed_index.value, label: globalResp.data.fear_and_greed_index.sentiment.replace(/_/g, " ") }
      : null,
    sol: sol?.solana ? { price: sol.solana.usd, change24h: sol.solana.usd_24h_change } : null,
    tradfi: {
      basketChange,
      leaders: stockRows.slice(0, 6).map((s) => ({ id: s.id, symbol: s.symbol.toUpperCase(), name: s.name, change: s.price_change_percentage_24h ?? null, image: s.image })),
    },
  };

  const trendRank = new Map((trending?.coins ?? []).map((c, i) => [c.item.id, i + 1]));

  // ---------- build coins ----------
  const coins: Coin[] = rows.map((r) => {
    const d = detailById.get(r.id) ?? null;
    const mint = d?.platforms?.solana || null;
    const votes = (d?.sentiment_votes_up_percentage ?? 0) + (d?.sentiment_votes_down_percentage ?? 0);
    return {
      id: r.id, symbol: r.symbol.toUpperCase(), name: r.name, image: r.image,
      price: r.current_price, marketCap: r.market_cap, volume24h: r.total_volume,
      change1h: r.price_change_percentage_1h_in_currency ?? null,
      change24h: r.price_change_percentage_24h_in_currency ?? r.price_change_percentage_24h ?? null,
      change7d: r.price_change_percentage_7d_in_currency ?? null,
      sparkline: r.sparkline_in_7d?.price ?? [],
      mint,
      narratives: NARRATIVES.filter((_, i) => membership[i].has(r.id)).map((x) => x.key),
      sentimentUp: votes > 0 ? d?.sentiment_votes_up_percentage ?? null : null,
      watchlist: d?.watchlist_portfolio_users ?? null,
      trendingRank: trendRank.get(r.id) ?? null,
      breakout: breakoutIds.has(r.id),
      trendingPool: mint ? trendingPoolMints.has(mint) : false,
      onchain: mint ? onchainByMint.get(mint) ?? null : null,
      pillars: [], meter: 0, driver: "liquidity", why: "",
    };
  });

  scoreCoins(coins, market, catById);

  // ---------- narratives ----------
  const totalVol = coins.reduce((a, c) => a + c.volume24h, 0) || 1;
  const narratives: NarrativeStat[] = NARRATIVES.map((nar) => {
    const members = coins.filter((c) => c.narratives.includes(nar.key));
    const cat = catById.get(nar.categoryId);
    const series = members.map((c) => rebase(c.sparkline)).filter((s) => s.length > 2);
    const len = Math.min(...series.map((s) => s.length), 999);
    const index7d = series.length ? Array.from({ length: len }, (_, i) => avg(series.map((s) => s[i])) ?? 100) : [];
    return {
      key: nar.key, label: nar.label, color: nar.color,
      change24h: cat?.market_cap_change_24h ?? null,
      marketCap: cat?.market_cap ?? null,
      volumeShare: members.reduce((a, c) => a + c.volume24h, 0) / totalVol,
      coinCount: members.length,
      index7d,
    };
  });

  coins.sort((a, b) => b.meter - a.meter);
  const news = await getNews(coins);
  for (const c of coins) c.research = research(c, news);
  const out: Dashboard = {
    updatedAt: new Date().toISOString(),
    hasKey,
    coins,
    narratives,
    market,
    alerts: buildAlerts(coins, narratives),
    news,
    thesis: buildThesis(coins, narratives, market, news),
    picks: [],
  };
  out.picks = buildPicks(out);
  return out;
}

// ---------- scoring ----------
function scoreCoins(coins: Coin[], market: Market, catById: Map<string, CategoryRow>) {
  const watchPct = percentiles(coins.map((c) => (c.watchlist ? Math.log10(c.watchlist + 1) : null)));
  const liqPct = percentiles(coins.map((c) => c.onchain?.liquidityUsd ?? null));
  const volPct = percentiles(coins.map((c) => c.onchain?.dexVolume24h ?? c.volume24h));
  const turnoverPct = percentiles(
    coins.map((c) => {
      const liq = c.onchain?.liquidityUsd;
      const vol = c.onchain?.dexVolume24h ?? c.volume24h;
      return liq ? vol / liq : c.marketCap ? vol / c.marketCap : null;
    }),
  );
  const memeChange = market.memeMarketCapChange;

  coins.forEach((c, i) => {
    // Attention: free CoinGecko attention signals (no X data).
    const attention: Signal[] = [
      { label: "CoinGecko trending searches", value: c.trendingRank ? `#${c.trendingRank} of 15` : "not trending", score: c.trendingRank ? clamp(100 - (c.trendingRank - 1) * 5) : 0 },
      ...(hasKey ? [{ label: "Solana trending pools", value: c.trendingPool ? "in trending pools" : "not in trending pools", score: c.trendingPool ? 100 : 0 }] : []),
      { label: "Community sentiment votes", value: c.sentimentUp != null ? `${Math.round(c.sentimentUp)}% bullish` : "no votes", score: c.sentimentUp },
      { label: "Watchlists on CoinGecko", value: c.watchlist != null ? `${c.watchlist.toLocaleString()} users` : "–", score: watchPct[i] },
    ];

    // Liquidity and volume.
    const o = c.onchain;
    const buyRatio = o && o.buys24h != null && o.sells24h != null && o.buys24h + o.sells24h > 0 ? o.buys24h / (o.buys24h + o.sells24h) : null;
    const liq = o?.liquidityUsd ?? null;
    const vol = o?.dexVolume24h ?? c.volume24h;
    const liquidity: Signal[] = [
      ...(liq != null ? [{ label: "Pool liquidity", value: usd(liq), score: liqPct[i] }] : []),
      { label: o?.dexVolume24h != null ? "DEX volume 24h" : "Volume 24h", value: usd(vol), score: volPct[i] },
      { label: liq ? "Turnover (volume / liquidity)" : "Turnover (volume / market cap)", value: liq ? `${(vol / liq).toFixed(1)}×` : c.marketCap ? `${((vol / c.marketCap) * 100).toFixed(1)}%` : "–", score: turnoverPct[i] },
      // Volume alone can't tell buying from a sell-off, so price direction counts too: -25% or worse scores 0.
      { label: "Price trend 24h", value: pct(c.change24h), score: c.change24h != null ? clamp(50 + c.change24h * 2) : null },
      ...(buyRatio != null ? [{ label: "Buys vs sells 24h", value: `${o!.buys24h!.toLocaleString()} / ${o!.sells24h!.toLocaleString()}`, score: clamp(50 + (buyRatio - 0.5) * 250) }] : []),
    ];

    // Narrative and market conditions.
    const narChanges = c.narratives.map((k) => catById.get(narrativeByKey[k].categoryId)?.market_cap_change_24h ?? null);
    const narChange = avg(narChanges) ?? memeChange;
    const linkedStock = c.narratives.map((k) => narrativeByKey[k].tradfi).find(Boolean);
    const stock = linkedStock ? market.tradfi.leaders.find((l) => l.symbol.toLowerCase() === linkedStock) : undefined;
    const tradfiChange = stock?.change ?? market.tradfi.basketChange;
    const narrative: Signal[] = [
      { label: c.narratives.length ? `Narrative: ${c.narratives.map((k) => narrativeByKey[k].label).join(", ")}` : "Solana memes overall", value: pct(narChange), score: narChange != null ? clamp(50 + narChange * 5) : null },
      { label: "Global crypto market 24h", value: pct(market.globalMarketCapChange), score: market.globalMarketCapChange != null ? clamp(50 + market.globalMarketCapChange * 8) : null },
      ...(market.fearGreed ? [{ label: "Fear and greed index", value: `${market.fearGreed.value} (${market.fearGreed.label})`, score: market.fearGreed.value }] : []),
      { label: stock ? `TradFi: ${stock.symbol} (xStock)` : "TradFi: xStocks basket", value: pct(tradfiChange), score: tradfiChange != null ? clamp(50 + tradfiChange * 8) : null },
    ];

    const pillars: Pillar[] = [
      { key: "attention", label: "Attention", score: avg(attention.map((s) => s.score)) ?? 0, signals: attention },
      { key: "liquidity", label: "Liquidity", score: avg(liquidity.map((s) => s.score)) ?? 0, signals: liquidity },
      { key: "narrative", label: "Narrative", score: avg(narrative.map((s) => s.score)) ?? 0, signals: narrative },
    ];
    c.pillars = pillars;
    const raw = 0.35 * pillars[0].score + 0.4 * pillars[1].score + 0.25 * pillars[2].score;
    // Crash guard: a coin down more than 15% in 24h loses meter in proportion, down to half at -50% or worse.
    const crash = c.change24h != null && c.change24h < -15 ? Math.max(0.5, 1 + c.change24h / 100) : 1;
    c.meter = Math.round(raw * crash);
    c.driver = [...pillars].sort((a, b) => b.score - a.score)[0].key;
    c.why = explain(c, narChange, tradfiChange, stock?.symbol);
  });
}

/** One plain sentence on why the coin is moving, built only from real numbers. */
function explain(c: Coin, narChange: number | null, tradfiChange: number | null, stockSymbol?: string): string {
  const parts: string[] = [];
  const move = c.change24h != null ? `${c.symbol} is ${c.change24h >= 0 ? "up" : "down"} ${Math.abs(c.change24h).toFixed(1)}% in 24h` : `${c.symbol} is moving`;
  if (c.change24h != null && c.change24h <= -15) {
    return `${move}. The volume is a sell-off, not buying: ${usd(c.onchain?.dexVolume24h ?? c.volume24h)} traded while the price fell, so the meter is cut and it is left out of top picks.`;
  }
  if (c.driver === "attention") {
    const bits = [];
    if (c.trendingRank) bits.push(`it is #${c.trendingRank} in CoinGecko trending searches`);
    if (c.trendingPool) bits.push("its pools are trending on Solana");
    if (c.sentimentUp != null) bits.push(`${Math.round(c.sentimentUp)}% of voters are bullish`);
    parts.push(`${move}, led by attention: ${bits.length ? bits.join(", ") : "watchlist interest is high"}.`);
  } else if (c.driver === "liquidity") {
    const o = c.onchain;
    const bits = [`${usd(o?.dexVolume24h ?? c.volume24h)} traded in 24h`];
    if (o?.liquidityUsd) bits.push(`against ${usd(o.liquidityUsd)} of pool liquidity`);
    if (o?.buys24h != null && o?.sells24h != null && o.sells24h > 0) bits.push(`with ${(o.buys24h / o.sells24h).toFixed(2)} buys per sell`);
    parts.push(`${move}, led by money flow: ${bits.join(" ")}.`);
  } else {
    const label = c.narratives.length ? c.narratives.map((k) => narrativeByKey[k].label).join(" and ") : "Solana memes";
    parts.push(`${move}, riding the narrative: ${label} ${narChange != null ? `${narChange >= 0 ? "gained" : "lost"} ${Math.abs(narChange).toFixed(1)}% in market cap today` : "is in focus"}.`);
  }
  if (stockSymbol && tradfiChange != null) parts.push(`On the TradFi side, ${stockSymbol} is ${pct(tradfiChange)}.`);
  return parts.join(" ");
}

// ---------- alerts ----------
function buildAlerts(coins: Coin[], narratives: NarrativeStat[]): Alert[] {
  const alerts: Alert[] = [];
  for (const c of coins) {
    if (c.change1h != null && c.change1h >= 6) alerts.push({ kind: "spike", title: `${c.symbol} price spike`, body: `${pct(c.change1h)} in the last hour`, coinId: c.id });
    if (c.trendingRank) alerts.push({ kind: "trending", title: `${c.symbol} is trending`, body: `#${c.trendingRank} in CoinGecko trending searches`, coinId: c.id });
    const o = c.onchain;
    if (o?.buys24h != null && o?.sells24h != null && o.sells24h > 0 && o.buys24h / o.sells24h >= 1.3)
      alerts.push({ kind: "buyers", title: `Buyers piling into ${c.symbol}`, body: `${(o.buys24h / o.sells24h).toFixed(2)} buys per sell in 24h`, coinId: c.id });
    if (o?.liquidityUsd && (o.dexVolume24h ?? 0) / o.liquidityUsd >= 3)
      alerts.push({ kind: "turnover", title: `${c.symbol} heavy turnover`, body: `${((o.dexVolume24h ?? 0) / o.liquidityUsd).toFixed(1)}× its pool liquidity traded today`, coinId: c.id });
    if (o?.liquidityUsd && c.marketCap && o.liquidityUsd / c.marketCap < 0.02)
      alerts.push({ kind: "thin", title: `${c.symbol} thin liquidity`, body: `only ${usd(o.liquidityUsd)} in pools for a ${usd(c.marketCap)} market cap`, coinId: c.id });
  }
  const best = [...narratives].filter((x) => x.change24h != null).sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0))[0];
  if (best) alerts.unshift({ kind: "narrative", title: `${best.label} leads the narratives`, body: `${pct(best.change24h)} category market cap in 24h` });
  const order: Alert["kind"][] = ["narrative", "spike", "trending", "buyers", "turnover", "thin"];
  return alerts.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).slice(0, 8);
}

export function relatedCoins(coin: Coin, all: Coin[], limit = 6): Coin[] {
  const shape = (c: Coin) => c.pillars.map((p) => p.score);
  const dist = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
  return all
    .filter((c) => c.id !== coin.id)
    .map((c) => {
      const shared = c.narratives.filter((k) => coin.narratives.includes(k)).length;
      const coTrending = c.trendingRank || c.trendingPool ? 1 : 0;
      const similarity = 100 - dist(shape(c), shape(coin)) / 1.73;
      return { c, rank: shared * 100 + coTrending * 30 + similarity * 0.5 };
    })
    .sort((a, b) => b.rank - a.rank)
    .slice(0, limit)
    .map((x) => x.c);
}

// ---------- thesis ----------
/** The "so what": a short market read built from the board, the news lean and TradFi. */
/**
 * Narrative of the day: ranks live narratives on 40% 24h price move, 40% share of volume and 20% news flow.
 * Narratives with fewer than 3 coins sit out. The dashboard panel and the market thesis both use this, so they always agree.
 */
export function rankNarratives(narratives: NarrativeStat[], news: NewsSummary): NarrativeStat[] {
  const live = narratives.filter((n) => n.coinCount > 0);
  const byMove = [...live].filter((n) => n.change24h != null).sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0));
  const byVol = [...live].sort((a, b) => b.volumeShare - a.volumeShare);
  const newsCount = (k: string) => news.byNarrative.find((x) => x.key === k)?.count ?? 0;
  const byNews = [...live].sort((a, b) => newsCount(b.key) - newsCount(a.key));
  const rank = (list: NarrativeStat[], k: string) => {
    const i = list.findIndex((x) => x.key === k);
    return i < 0 ? 0 : 1 - i / Math.max(1, list.length - 1);
  };
  const pool = live.filter((n) => n.coinCount >= 3);
  return (pool.length ? pool : live)
    .map((n) => ({ n, score: 0.4 * rank(byMove, n.key) + 0.4 * rank(byVol, n.key) + 0.2 * rank(byNews, n.key) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.n);
}

function buildThesis(coins: Coin[], narratives: NarrativeStat[], market: Market, news: NewsSummary): Thesis {
  const score = (c: Coin, k: Coin["driver"]) => c.pillars.find((p) => p.key === k)?.score ?? 0;
  const live = narratives.filter((n) => n.coinCount > 0);
  const byMove = [...live].filter((n) => n.change24h != null).sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0));
  const byVolume = [...live].sort((a, b) => b.volumeShare - a.volumeShare);
  const leader = rankNarratives(narratives, news)[0];
  const bestMove = byMove[0];
  const laggard = byMove[byMove.length - 1];
  const moneyLed = coins.filter((c) => c.driver === "liquidity").length;
  const hypeLed = coins.filter((c) => c.driver === "attention").length;
  const fg = market.fearGreed;

  const riskOff = (market.globalMarketCapChange ?? 0) < 0 && (fg?.value ?? 50) < 40;
  const riskOn = (market.globalMarketCapChange ?? 0) > 0 && (fg?.value ?? 50) > 55;
  const headline = riskOff
    ? leader && (leader.change24h ?? 0) > 0
      ? `Risk-off market, but the ${leader.label} narrative is bucking it`
      : `Risk-off market: memes are rotating, and ${leader?.label ?? "no narrative"} leads the rotation`
    : riskOn
      ? `Risk-on: the ${leader?.label ?? "meme"} narrative leads the rotation`
      : `Choppy market: the ${leader?.label ?? "meme"} narrative holds the bid`;

  const points: string[] = [];
  points.push(
    `Mood: fear and greed sits at ${fg ? `${fg.value} (${fg.label})` : "n/a"}, the global crypto market is ${pct(market.globalMarketCapChange)} and Solana meme market cap is ${pct(market.memeMarketCapChange)} in 24h.`,
  );
  if (leader)
    points.push(
      `Narrative: ${leader.label} is the narrative of the day (${pct(leader.change24h)} in 24h, ${Math.round(leader.volumeShare * 100)}% of meme volume).${bestMove && bestMove.key !== leader.key ? ` ${bestMove.label} has the best price move at ${pct(bestMove.change24h)}${bestMove.volumeShare < leader.volumeShare ? " but less volume behind it" : ""}.` : ""}${laggard && laggard.key !== leader.key ? ` ${laggard.label} lags at ${pct(laggard.change24h)}.` : ""}${byVolume[0] && byVolume[0].key !== leader.key ? ` ${byVolume[0].label} takes the biggest share of volume (${Math.round(byVolume[0].volumeShare * 100)}%).` : ""}`,
    );
  points.push(
    `Flow: ${moneyLed} of ${coins.length} coins are money-led and ${hypeLed} are attention-led. ${moneyLed > hypeLed ? "Real volume is doing more work than hype." : "Hype is running ahead of money, so moves are fragile."}`,
  );
  if (news.items.length) {
    const top = news.byNarrative[0];
    points.push(
      `News: ${news.items.length} headlines in the last 48h from ${news.sources.join(", ")} lean ${news.bullish > news.bearish ? "bullish" : news.bearish > news.bullish ? "bearish" : "mixed"} (${news.bullish} bullish, ${news.bearish} bearish)${top ? `, and ${top.label} is the most-covered narrative` : ""}.`,
    );
  }
  if (market.tradfi.basketChange != null) {
    const nv = market.tradfi.leaders.find((l) => l.symbol.toLowerCase().startsWith("nvda"));
    points.push(
      `TradFi: tokenized stocks on Solana are ${pct(market.tradfi.basketChange)} as a basket${nv ? `, with ${nv.symbol} at ${pct(nv.change)}, the tell for AI coins` : ""}.`,
    );
  }

  const earlyMoney = [...coins]
    .filter((c) => score(c, "liquidity") - score(c, "attention") >= 30 && (c.change24h ?? 0) > -10)
    .sort((a, b) => score(b, "liquidity") - score(b, "attention") - (score(a, "liquidity") - score(a, "attention")))
    .slice(0, 4)
    .map((c) => c.id);
  const hypeRisk = [...coins]
    .filter((c) => score(c, "attention") - score(c, "liquidity") >= 15)
    .sort((a, b) => score(b, "attention") - score(b, "liquidity") - (score(a, "attention") - score(a, "liquidity")))
    .slice(0, 4)
    .map((c) => c.id);

  return { headline, points, earlyMoney, hypeRisk };
}

// ---------- top picks ----------
const VOICES = ["blknoiz06", "MustStopMurad", "aeyakovenko", "CryptoKaleo", "frankdegods"];

/** The calls the board is making right now, each with the evidence behind it. */
function buildPicks(d: Dashboard): Pick[] {
  const byId = new Map(d.coins.map((c) => [c.id, c]));
  const chosen: { c: Coin; call: Pick["call"] }[] = [];
  // A pick needs the price to agree: nothing down more than 10% in 24h or 5% in the last hour.
  const healthy = (c: Coin) => (c.change24h ?? 0) > -10 && (c.change1h ?? 0) > -5;
  for (const c of d.coins.filter(healthy).slice(0, 3)) chosen.push({ c, call: c.driver === "narrative" ? "Narrative play" : "Momentum" });
  // One breakout slot: the biggest 24h mover (+15% or more) whose move has real trading behind it:
  // volume at least 15% of market cap, not collapsing in the last hour, and not sell-heavy onchain.
  const backed = (c: Coin) => {
    const o = c.onchain;
    const buyShare = o?.buys24h != null && o?.sells24h != null && o.buys24h + o.sells24h > 0 ? o.buys24h / (o.buys24h + o.sells24h) : null;
    return c.marketCap > 0 && c.volume24h / c.marketCap >= 0.15 && (buyShare == null || buyShare >= 0.45);
  };
  const breakout = [...d.coins]
    .filter((c) => (c.change24h ?? 0) >= BREAKOUT_MIN_MOVE && (c.change1h ?? 0) > -10 && backed(c) && !chosen.some((x) => x.c.id === c.id))
    .sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0))[0];
  if (breakout) chosen.push({ c: breakout, call: "Breakout" });
  for (const id of d.thesis.earlyMoney) {
    const c = byId.get(id);
    if (c && healthy(c) && !chosen.some((x) => x.c.id === id) && chosen.length < 5) chosen.push({ c, call: "Early money" });
  }
  return chosen.map(({ c, call }) => {
    const strong = c.pillars
      .flatMap((p) => p.signals)
      .filter((s) => s.score != null && s.score >= 60)
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, 4)
      .map((s) => ({ label: s.label, value: s.value }));
    const headlines = d.news.items
      .filter((n) => n.coinIds.includes(c.id) || n.narratives.some((k) => c.narratives.includes(k)))
      .slice(0, 3)
      .map((n) => ({ title: n.title, url: n.url, source: n.source, lean: n.lean }));
    const tag = encodeURIComponent(`$${c.symbol}`);
    const voices = encodeURIComponent(`$${c.symbol} (${VOICES.map((v) => `from:${v}`).join(" OR ")})`);
    return {
      coinId: c.id,
      call,
      conviction: c.meter,
      thesis: call === "Breakout" && c.research ? `${c.research.verdict} ${c.research.points.slice(0, 2).map((p) => p.text).join(" ")}` : c.why,
      evidence: strong.length ? strong : c.pillars.map((p) => ({ label: p.label, value: `${Math.round(p.score)}/100` })),
      headlines,
      xSearch: `https://x.com/search?q=${tag}&f=live`,
      xVoices: `https://x.com/search?q=${voices}&f=live`,
    };
  });
}

// ---------- on-the-spot research ----------
/** A short research note on any coin, written from the live numbers: the move, the money, the attention, the news, the risks. */
function research(c: Coin, news: NewsSummary): Research {
  const o = c.onchain;
  const turnover = c.marketCap ? c.volume24h / c.marketCap : null;
  const buys = o?.buys24h ?? null, sells = o?.sells24h ?? null;
  const buyShare = buys != null && sells != null && buys + sells > 0 ? buys / (buys + sells) : null;
  const poolAgeDays = o?.poolCreatedAt ? (Date.now() - Date.parse(o.poolCreatedAt)) / 86_400_000 : null;
  const stories = news.items.filter((n) => n.coinIds.includes(c.id));
  const points: Research["points"] = [];
  const risks: string[] = [];

  const h1 = c.change1h;
  points.push({
    label: "The move",
    text: `${c.symbol} is ${pct(c.change24h)} in 24h and ${pct(c.change7d)} over 7 days${h1 != null ? `; the last hour is ${pct(h1)}${h1 <= -3 ? ", so it is cooling off" : h1 >= 3 ? ", so it is still running" : ""}` : ""}.`,
  });
  const money = [`${usd(c.volume24h)} traded in 24h on a ${usd(c.marketCap)} market cap`];
  if (turnover != null) money.push(`${(turnover * 100).toFixed(0)}% turnover${turnover >= 0.5 ? ", very heavy for its size" : turnover >= 0.15 ? ", active trading" : ", light trading"}`);
  if (o?.liquidityUsd != null) money.push(`${usd(o.liquidityUsd)} of pool liquidity`);
  if (buyShare != null) money.push(`${buys!.toLocaleString()} buys vs ${sells!.toLocaleString()} sells${o?.buyers24h ? ` from ${o.buyers24h.toLocaleString()} buyers` : ""}`);
  points.push({ label: "The money", text: money.join(", ") + "." });
  const att: string[] = [];
  if (c.trendingRank) att.push(`#${c.trendingRank} in CoinGecko trending searches`);
  if (c.trendingPool) att.push("its pool is trending on Solana DEXs");
  if (c.watchlist) att.push(`${c.watchlist.toLocaleString()} CoinGecko watchlists`);
  if (c.sentimentUp != null) att.push(`${Math.round(c.sentimentUp)}% bullish votes`);
  points.push({ label: "The attention", text: att.length ? `${att.join(", ")}.` : "No CoinGecko attention signal yet (not trending, few watchlists): the move is ahead of the wider crowd, or it is a small group trading it. Check who is posting it on X." });
  if (c.narratives.length) points.push({ label: "The narrative", text: `Part of ${c.narratives.map((k) => narrativeByKey[k].label).join(" and ")}, ${c.pillars.find((p) => p.key === "narrative")!.score >= 55 ? "which has tailwind today" : "which is not leading today"}.` });
  points.push({ label: "In the news", text: stories.length ? `${stories.length} recent ${stories.length === 1 ? "story" : "stories"}, latest: "${stories[0].title}" (${stories[0].source}).` : "No news story names it yet, so this is a market-led move." });

  if (c.marketCap && c.marketCap < 5e6) risks.push(`Small cap (${usd(c.marketCap)}): a few wallets can move it hard both ways.`);
  if (o?.liquidityUsd != null && o.liquidityUsd < 250e3) risks.push(`Thin liquidity (${usd(o.liquidityUsd)}): big orders will slip.`);
  if (poolAgeDays != null && poolAgeDays < 7) risks.push(`Main pool is only ${Math.max(1, Math.round(poolAgeDays))} day${poolAgeDays < 1.5 ? "" : "s"} old.`);
  if (buyShare != null && buyShare < 0.45) risks.push("More sells than buys onchain: holders are taking profit.");
  if (h1 != null && h1 <= -5) risks.push(`Pulling back ${pct(h1)} in the last hour.`);
  if ((c.change24h ?? 0) >= 30 && !att.length) risks.push("Big move with no broad attention yet: early, or easy to reverse.");

  const strong = (turnover ?? 0) >= 0.15 && (buyShare == null || buyShare >= 0.5) && (h1 ?? 0) > -5;
  const tone: Research["tone"] = (c.change24h ?? 0) <= -15 ? "risk" : strong && risks.length <= 1 ? "good" : risks.length >= 3 ? "risk" : "watch";
  const verdict =
    (c.change24h ?? 0) <= -15 ? `${c.symbol} is in a sell-off.`
    : (c.change24h ?? 0) >= 15 && tone === "good" ? `${c.symbol} is breaking out with real trading behind it.`
    : (c.change24h ?? 0) >= 15 ? `${c.symbol} is breaking out, but it is early and risky.`
    : tone === "good" ? `${c.symbol} has steady money flow behind it.`
    : `${c.symbol} is one to watch, not chase.`;
  return { verdict, tone, points, risks };
}

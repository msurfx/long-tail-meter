// Sol Ecosystem: the same "narrative of the day" method, run across Solana sectors beyond memes.
// Each sector is a CoinGecko category, intersected with CoinGecko's Solana Ecosystem list,
// so only coins that live on Solana count. Free endpoints only; cached for 30 minutes.

import { cg, getSolanaNativeIds } from "./coingecko";
import { pct, usd } from "./format";
import type { NewsItem } from "./types";

export type Sector = { key: string; label: string; categoryId: string; color: string; words: string[] };

export const SECTORS: Sector[] = [
  { key: "rwa", label: "RWA", categoryId: "real-world-assets-rwa", color: "#ffd166", words: ["rwa", "real-world asset", "real world asset", "tokeniz", "treasur", "xstock", "ondo"] },
  { key: "depin", label: "DePIN", categoryId: "depin", color: "#4cc9f0", words: ["depin", "helium", "render", "hivemapper", "io.net", "grass", "physical infrastructure"] },
  { key: "ai", label: "AI", categoryId: "artificial-intelligence", color: "#b388ff", words: [" ai ", "artificial intelligence", "ai agent", "agents", "nvidia"] },
  { key: "defi", label: "DeFi", categoryId: "decentralized-finance-defi", color: "#14f195", words: ["defi", "jupiter", "raydium", "kamino", "drift", "orca", "lending", "dex"] },
  { key: "lst", label: "Liquid staking", categoryId: "liquid-staked-sol", color: "#ff9f45", words: ["staking", "staked", "jito", "marinade", "lst", "sol etf"] },
  { key: "gaming", label: "Gaming", categoryId: "gaming", color: "#ff5c8a", words: ["gaming", "gamefi", "game "] },
  { key: "payments", label: "Payments", categoryId: "payment-solutions", color: "#a3ff4c", words: ["payment", "payments", "paypal", "visa", "stripe", "pyusd"] },
];

type Row = {
  id: string; symbol: string; name: string; image: string | null;
  current_price: number; market_cap: number; total_volume: number;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
};

export type EcoCoin = {
  id: string; symbol: string; name: string; image: string | null;
  price: number; marketCap: number; volume24h: number;
  change24h: number | null; change7d: number | null;
  turnover: number; // 24h volume / market cap
  score: number; // 0..100 leader score
  role: string; // "Momentum", "Inflow", "Hype risk", "Heavyweight", "Steady"
};

export type SectorStat = {
  key: string; label: string; color: string;
  coinCount: number; marketCap: number; volume24h: number;
  change24h: number | null; // market-cap weighted 24h move of its Solana coins
  change7d: number | null;
  volumeShare: number; // share of all sector volume on Solana
  newsCount: number;
  score: number; // 0..1 sector-of-the-day blend
  leaders: EcoCoin[];
  conclusion: string;
  articles: { title: string; url: string; source: string }[];
};

export type Ecosystem = { sectors: SectorStat[]; leader: SectorStat | null; why: string; coinsTracked: number };

const STABLE = /^(usdc|usdt|pyusd|usds|usde|dai|fdusd|usdg|eurc|usd1|susd|ausd)$/i;

function percentile(values: number[], v: number): number {
  if (values.length < 2) return 50;
  let below = 0;
  for (const x of values) if (x < v) below++;
  return (below / (values.length - 1)) * 100;
}
const rankScore = (list: number[], v: number) => percentile(list, v) / 100;

export async function getEcosystem(news: NewsItem[]): Promise<Ecosystem> {
  const [solanaPage1, solanaPage2, memes, aiMemes, ...lists] = await Promise.all([
    cg<Row[]>(`/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=250&page=1&price_change_percentage=24h,7d`, 1800),
    cg<Row[]>(`/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=250&page=2&price_change_percentage=24h,7d`, 1800),
    cg<{ id: string }[]>(`/coins/markets?vs_currency=usd&category=solana-meme-coins&order=market_cap_desc&per_page=250&page=1`, 1800),
    cg<{ id: string }[]>(`/coins/markets?vs_currency=usd&category=ai-meme-coins&order=volume_desc&per_page=250&page=1`, 1800),
    ...SECTORS.map((s) => cg<{ id: string }[]>(`/coins/markets?vs_currency=usd&category=${s.categoryId}&order=market_cap_desc&per_page=250&page=1`, 1800)),
  ]);

  const nativeIds = await getSolanaNativeIds();
  const native = nativeIds ? new Set(nativeIds) : null;
  const memeIds = new Set([...(memes ?? []), ...(aiMemes ?? [])].map((r) => r.id));
  const solana = new Map<string, Row>();
  for (const r of [...(solanaPage1 ?? []), ...(solanaPage2 ?? [])]) {
    if (!r?.id || !r.market_cap || STABLE.test(r.symbol) || memeIds.has(r.id)) continue;
    if (native && !native.has(r.id)) continue; // bridged coins from other chains (CAKE, FRAX, LINK...) stay out
    // Skip yield-bearing dollar and treasury tokens (USDY, BUIDL, OUSG...): they barely move and would swamp the weighted move.
    const d24 = Math.abs(r.price_change_percentage_24h_in_currency ?? 0), d7 = Math.abs(r.price_change_percentage_7d_in_currency ?? 0);
    if (d24 < 0.3 && d7 < 1) continue;
    solana.set(r.id, r);
  }

  // Score every Solana coin that sits in at least one sector, against all of them, so leaders compare across sectors.
  const members = SECTORS.map((_, i) => (lists[i] ?? []).map((r) => solana.get(r.id)).filter((r): r is Row => !!r));
  const all = [...new Map(members.flat().map((r) => [r.id, r])).values()];
  const turn = (r: Row) => (r.market_cap ? r.total_volume / r.market_cap : 0);
  const T = all.map(turn), V = all.map((r) => r.total_volume), M = all.map((r) => r.market_cap);
  const C24 = all.map((r) => r.price_change_percentage_24h_in_currency ?? 0), C7 = all.map((r) => r.price_change_percentage_7d_in_currency ?? 0);
  const toCoin = (r: Row): EcoCoin => {
    const liq = (percentile(T, turn(r)) + percentile(V, r.total_volume)) / 2;
    const mom = (percentile(C24, r.price_change_percentage_24h_in_currency ?? 0) + percentile(C7, r.price_change_percentage_7d_in_currency ?? 0)) / 2;
    const size = percentile(M, r.market_cap);
    const score = Math.round(0.4 * liq + 0.35 * mom + 0.25 * size);
    const role =
      mom > 70 && liq < 35 ? "Hype risk"
      : liq > 70 && mom < 50 ? "Inflow"
      : mom > 70 && liq > 60 ? "Momentum"
      : size > 80 ? "Heavyweight"
      : "Steady";
    return {
      id: r.id, symbol: r.symbol.toUpperCase(), name: r.name, image: r.image,
      price: r.current_price, marketCap: r.market_cap, volume24h: r.total_volume,
      change24h: r.price_change_percentage_24h_in_currency ?? null, change7d: r.price_change_percentage_7d_in_currency ?? null,
      turnover: turn(r), score, role,
    };
  };

  const totalVol = members.reduce((a, m) => a + m.reduce((b, r) => b + r.total_volume, 0), 0) || 1;
  const lower = news.map((n) => ({ n, text: ` ${n.title} ${n.summary} `.toLowerCase() }));
  const base = SECTORS.map((s, i) => {
    const rows = members[i];
    const mcap = rows.reduce((a, r) => a + r.market_cap, 0);
    const vol = rows.reduce((a, r) => a + r.total_volume, 0);
    const wavg = (f: (r: Row) => number | null | undefined) => {
      const w = rows.filter((r) => f(r) != null);
      const wm = w.reduce((a, r) => a + r.market_cap, 0);
      return wm ? w.reduce((a, r) => a + (f(r) as number) * r.market_cap, 0) / wm : null;
    };
    const names = rows.slice(0, 15).flatMap((r) => [` ${r.name.toLowerCase()} `, ` $${r.symbol.toLowerCase()} `]);
    const hits = lower.filter(({ text }) => s.words.some((w) => text.includes(w)) || names.some((w) => text.includes(w))).map(({ n }) => n);
    const leaders = rows.map(toCoin).sort((a, b) => b.score - a.score);
    return {
      key: s.key, label: s.label, color: s.color, coinCount: rows.length, marketCap: mcap, volume24h: vol,
      change24h: wavg((r) => r.price_change_percentage_24h_in_currency), change7d: wavg((r) => r.price_change_percentage_7d_in_currency),
      volumeShare: vol / totalVol, newsCount: hits.length, score: 0, leaders, conclusion: "",
      articles: hits.slice(0, 3).map((n) => ({ title: n.title, url: n.url, source: n.source })),
    } satisfies SectorStat;
  }).filter((s) => s.coinCount > 0);

  // Sector of the day: the same 40/40/20 blend as the meme narrative of the day.
  const moves = base.map((s) => s.change24h ?? -999), shares = base.map((s) => s.volumeShare), press = base.map((s) => s.newsCount);
  for (const s of base) s.score = 0.4 * rankScore(moves, s.change24h ?? -999) + 0.4 * rankScore(shares, s.volumeShare) + 0.2 * rankScore(press, s.newsCount);
  base.sort((a, b) => b.score - a.score);

  // Many coins sit in several sectors (ZBCN is RWA, DeFi, DePIN and Payments). Show each coin only in the
  // highest-ranked sector it belongs to, unless that would leave a sector with fewer than 3 leaders.
  const shown = new Set<string>();
  for (const s of base) {
    const fresh = s.leaders.filter((c) => !shown.has(c.id));
    s.leaders = (fresh.length >= 3 ? fresh : s.leaders).slice(0, 5);
    for (const c of s.leaders) shown.add(c.id);
  }

  for (const s of base) {
    const [a, b] = s.leaders;
    const risk = s.leaders.find((c) => c.role === "Hype risk");
    const inflow = s.leaders.find((c) => c.role === "Inflow");
    const tone = (s.change24h ?? 0) > 1 ? "is bid" : (s.change24h ?? 0) < -1 ? "is under pressure" : "is flat";
    s.conclusion = [
      `${s.label} on Solana ${tone} (${pct(s.change24h)} 24h, ${pct(s.change7d)} 7d) with ${usd(s.volume24h)} traded across ${s.coinCount} coins.`,
      a ? `${a.symbol} leads at ${a.score}/100 (${a.role === "Inflow" ? "money flowing in" : a.role.toLowerCase()}, ${pct(a.change24h)} 24h, ${(a.turnover * 100).toFixed(1)}% turnover)${b ? `, with ${b.symbol} next at ${b.score}` : ""}.` : "",
      inflow && inflow !== a ? `${inflow.symbol} shows money flowing in ahead of price.` : "",
      risk ? `${risk.symbol} is moving faster than its volume backs up, so treat it as hype risk.` : "",
    ].filter(Boolean).join(" ");
  }

  const leader = base[0] ?? null;
  const why = leader
    ? `${leader.label} is the Solana sector of the day: #${[...base].sort((x, y) => (y.change24h ?? -999) - (x.change24h ?? -999)).indexOf(leader) + 1} by 24h move (${pct(leader.change24h)}), #${[...base].sort((x, y) => y.volumeShare - x.volumeShare).indexOf(leader) + 1} by share of sector volume (${(leader.volumeShare * 100).toFixed(0)}%), and ${leader.newsCount} ${leader.newsCount === 1 ? "story" : "stories"} in today's news.`
    : "";
  return { sectors: base, leader, why, coinsTracked: all.length };
}

export type Onchain = {
  liquidityUsd: number | null;
  dexVolume24h: number | null;
  buys24h: number | null;
  sells24h: number | null;
  buyers24h: number | null;
  sellers24h: number | null;
  poolName: string | null;
  poolCreatedAt: string | null;
};

export type Signal = { label: string; value: string; score: number | null };

export type Pillar = { key: "attention" | "liquidity" | "narrative"; label: string; score: number; signals: Signal[] };

export type Coin = {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  price: number;
  marketCap: number;
  volume24h: number;
  change1h: number | null;
  change24h: number | null;
  change7d: number | null;
  sparkline: number[];
  mint: string | null;
  narratives: string[]; // narrative keys
  sentimentUp: number | null;
  watchlist: number | null;
  trendingRank: number | null; // rank in CoinGecko trending searches (1 = top)
  trendingPool: boolean; // in Solana onchain trending pools
  research?: Research; // on-the-spot write-up built from the live numbers
  breakout?: boolean; // pulled in from outside the top coins by volume because of a big move or trending
  onchain: Onchain | null;
  pillars: Pillar[];
  meter: number;
  driver: "attention" | "liquidity" | "narrative";
  why: string;
};

export type NarrativeStat = {
  key: string;
  label: string;
  color: string;
  change24h: number | null; // category market cap change
  marketCap: number | null;
  volumeShare: number; // share of universe 24h volume
  coinCount: number;
  index7d: number[]; // averaged, rebased-to-100 7d price index of member coins
};

export type Alert = { kind: "spike" | "trending" | "buyers" | "turnover" | "thin" | "narrative"; title: string; body: string; coinId?: string };

export type Market = {
  memeMarketCap: number | null;
  memeMarketCapChange: number | null;
  memeVolume24h: number | null;
  globalMarketCapChange: number | null;
  fearGreed: { value: number; label: string } | null;
  sol: { price: number; change24h: number } | null;
  tradfi: { basketChange: number | null; leaders: { id: string; symbol: string; name: string; change: number | null; image: string | null }[] };
};

export type NewsItem = {
  source: string;
  title: string;
  url: string;
  publishedAt: string;
  summary: string;
  image: string | null;
  coinIds: string[];
  narratives: string[];
  lean: "bullish" | "bearish" | "neutral";
  relevance: number;
};

export type NewsSummary = {
  items: NewsItem[];
  sources: string[];
  bullish: number;
  bearish: number;
  neutral: number;
  byNarrative: { key: string; label: string; color: string; count: number; lean: number }[];
  posts: NewsPost[]; // X posts embedded in the articles, found by reading the article pages
};

export type NewsPost = { id: string; handle: string; url: string; articleTitle: string; articleUrl: string; source: string; lean: NewsItem["lean"] };

export type Thesis = {
  headline: string;
  points: string[];
  earlyMoney: string[]; // coin ids: liquidity leading attention
  hypeRisk: string[]; // coin ids: attention far ahead of liquidity
};

export type Pick = {
  coinId: string;
  call: "Momentum" | "Early money" | "Narrative play" | "Breakout";
  conviction: number; // the meter
  thesis: string;
  evidence: { label: string; value: string }[];
  headlines: { title: string; url: string; source: string; lean: string }[];
  xSearch: string; // live X search for the cashtag
  xVoices: string; // the same search limited to accounts that move meme narratives
};

export type Dashboard = {
  updatedAt: string;
  hasKey: boolean;
  coins: Coin[];
  narratives: NarrativeStat[];
  market: Market;
  alerts: Alert[];
  news: NewsSummary;
  thesis: Thesis;
  picks: Pick[];
};

export type Research = { verdict: string; tone: "good" | "watch" | "risk"; points: { label: string; text: string }[]; risks: string[] };

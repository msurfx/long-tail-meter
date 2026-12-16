// Live narrative feed from free, public crypto news RSS feeds.
// Each headline is tagged with the board's coins and narratives it mentions and given a
// bullish / bearish lean from a simple keyword lexicon. No paid APIs, no scraping.

import type { NewsPost, Coin, NewsItem, NewsSummary } from "./types";
import { NARRATIVES } from "./narratives";

const FEEDS = [
  { source: "Cointelegraph", url: "https://cointelegraph.com/rss" },
  { source: "Decrypt", url: "https://decrypt.co/feed" },
  { source: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" },
  { source: "CryptoSlate", url: "https://cryptoslate.com/feed/" },
  { source: "Blockworks", url: "https://blockworks.co/feed" },
  { source: "The Defiant", url: "https://thedefiant.io/api/feed" },
];

const BULL = ["surge", "surges", "soar", "soars", "rally", "rallies", "jump", "jumps", "gain", "gains", "record", "all-time high", "ath", "pump", "pumps", "breakout", "inflow", "inflows", "approve", "approved", "approval", "launch", "launches", "partnership", "bullish", "buy", "buys", "adopt", "adoption", "rebound", "rebounds", "climb", "climbs", "spike", "spikes", "boost", "upgrade", "listing", "lists", "accumulate", "whale buys"];
const BEAR = ["crash", "crashes", "plunge", "plunges", "drop", "drops", "fall", "falls", "slump", "slumps", "hack", "hacked", "exploit", "breach", "lawsuit", "sues", "sell-off", "selloff", "outflow", "outflows", "liquidation", "liquidations", "fear", "ban", "bans", "scam", "rug", "rugpull", "bearish", "dump", "dumps", "decline", "declines", "tumble", "tumbles", "warning", "delist", "fraud", "probe", "slide", "slides", "loses", "loss"];

const NARRATIVE_WORDS: Record<string, string[]> = {
  ai: [" ai ", "artificial intelligence", "ai agent", "agents", "nvidia", "openai", "anthropic"],
  dog: ["dog", "doge", "shiba", "bonk", "wif"],
  cat: ["cat ", "cats", "popcat", "mew"],
  frog: ["frog", "pepe"],
  politics: ["trump", "election", "politic", "congress", "white house", "senate", "melania", "maga", "president", "tariff", "sec chair", "lawmakers"],
  celebrity: ["celebrity", "kanye", "influencer"],
  pumpfun: ["pump.fun", "pumpfun", "pump fun"],
};
const MEME_WORDS = ["memecoin", "meme coin", "meme", "solana", "sol ", "dex", "pump.fun"];

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#8217;|&rsquo;/g, "'")
    .replace(/&#8216;|&lsquo;/g, "'")
    .replace(/&#822[01];|&[lr]dquo;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tag = (block: string, name: string) => {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : "";
};

async function fetchFeed(source: string, url: string) {
  try {
    const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (SolWiredDaily RSS reader)" }, next: { revalidate: 300 } });
    if (!res.ok) return [];
    const xml = await res.text();
    return xml
      .split(/<item[\s>]/i)
      .slice(1)
      .slice(0, 40)
      .map((block) => ({
        source,
        title: tag(block, "title"),
        url: tag(block, "link") || (block.match(/<guid[^>]*>([^<]+)<\/guid>/)?.[1] ?? ""),
        publishedAt: new Date(tag(block, "pubDate") || Date.now()).toISOString(),
        summary: tag(block, "description").slice(0, 220),
        image:
          block.match(/<media:content[^>]+url="([^"]+)"/i)?.[1] ??
          block.match(/<media:thumbnail[^>]+url="([^"]+)"/i)?.[1] ??
          block.match(/<enclosure[^>]+url="([^"]+)"[^>]*type="image/i)?.[1] ??
          block.match(/<img[^>]+src="([^"]+)"/i)?.[1] ??
          null,
      }))
      .filter((x) => x.title && x.url);
  } catch {
    return [];
  }
}

function countHits(text: string, words: string[]) {
  let n = 0;
  for (const w of words) {
    const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").trim()}\\b`, "i");
    if (re.test(text)) n++;
  }
  return n;
}

export async function getNews(coins: Coin[]): Promise<NewsSummary> {
  const raw = (await Promise.all(FEEDS.map((f) => fetchFeed(f.source, f.url)))).flat();
  const seen = new Set<string>();
  const dayAgo = Date.now() - 48 * 3600e3;

  const items: NewsItem[] = raw
    .filter((r) => {
      const k = r.title.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return Date.parse(r.publishedAt) > dayAgo;
    })
    .map((r) => {
      const text = ` ${r.title} ${r.summary} `.toLowerCase();
      const coinIds = coins
        .filter((c) => {
          const sym = c.symbol.toLowerCase();
          const name = c.name.toLowerCase();
          return (
            text.includes(`$${sym}`) ||
            (sym.length >= 3 && new RegExp(`\\b${sym.replace(/[^a-z0-9]/g, "")}\\b`).test(text) && !["the", "act", "giga", "cat"].includes(sym)) ||
            (name.length >= 5 && text.includes(name))
          );
        })
        .map((c) => c.id);
      const narratives = NARRATIVES.filter((n) => countHits(text, NARRATIVE_WORDS[n.key] ?? []) > 0).map((n) => n.key);
      const bull = countHits(text, BULL);
      const bear = countHits(text, BEAR);
      const lean: NewsItem["lean"] = bull > bear ? "bullish" : bear > bull ? "bearish" : "neutral";
      const memeRelevance = countHits(text, MEME_WORDS) + coinIds.length * 2 + narratives.length;
      return { ...r, coinIds, narratives, lean, relevance: memeRelevance };
    })
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  const bullish = items.filter((i) => i.lean === "bullish").length;
  const bearish = items.filter((i) => i.lean === "bearish").length;
  const byNarrative = NARRATIVES.map((n) => {
    const hits = items.filter((i) => i.narratives.includes(n.key));
    const b = hits.filter((i) => i.lean === "bullish").length;
    const s = hits.filter((i) => i.lean === "bearish").length;
    return { key: n.key, label: n.label, color: n.color, count: hits.length, lean: hits.length ? (b - s) / hits.length : 0 };
  })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);

  return {
    items,
    sources: [...new Set(items.map((i) => i.source))],
    bullish,
    bearish,
    neutral: items.length - bullish - bearish,
    byNarrative,
    posts: await getNewsPosts(items),
  };
}

/**
 * X posts that news articles embed. We read the public article pages (already linked from the feed)
 * and pick up the post links in them: real posts, chosen by journalists, no scraping of X itself.
 */
export async function getNewsPosts(items: NewsItem[]): Promise<NewsPost[]> {
  const picked = [...items].sort((a, b) => b.relevance - a.relevance || Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 14);
  const found = await Promise.all(
    picked.map(async (it) => {
      try {
        const res = await fetch(it.url, { headers: { "user-agent": "Mozilla/5.0 (SolWiredDaily reader)" }, next: { revalidate: 900 } });
        if (!res.ok) return [];
        const html = await res.text();
        const seen = new Set<string>();
        const posts: NewsPost[] = [];
        for (const m of html.matchAll(/(?:twitter|x)\.com\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d{8,20})/g)) {
          const [, handle, id] = m;
          if (seen.has(id) || ["i", "intent", "share", "home"].includes(handle.toLowerCase())) continue;
          seen.add(id);
          posts.push({ id, handle, url: `https://x.com/${handle}/status/${id}`, articleTitle: it.title, articleUrl: it.url, source: it.source, lean: it.lean });
          if (posts.length >= 2) break; // the first embeds are the ones the story is about
        }
        return posts;
      } catch {
        return [];
      }
    }),
  );
  const out: NewsPost[] = [];
  const ids = new Set<string>();
  for (const p of found.flat()) {
    if (ids.has(p.id)) continue;
    ids.add(p.id);
    out.push(p);
  }
  return out.slice(0, 8);
}

// The built-in analyst: answers questions from the live board, news and thesis.
// It needs no API key. When ANTHROPIC_API_KEY is set, /api/ask hands the same
// context to Claude for a free-form answer instead.

import type { Coin, Dashboard } from "./types";
import { NARRATIVES, narrativeByKey } from "./narratives";
import { pct, usd } from "./format";

export type Answer = { text: string; coinIds: string[] };

const pillar = (c: Coin, k: Coin["driver"]) => Math.round(c.pillars.find((p) => p.key === k)?.score ?? 0);
const line = (c: Coin) =>
  `- **$${c.symbol}** meter ${c.meter} (attention ${pillar(c, "attention")}, liquidity ${pillar(c, "liquidity")}, narrative ${pillar(c, "narrative")}), ${usd(c.price, 4)}, ${pct(c.change24h)} 24h`;

function findCoins(q: string, coins: Coin[]): Coin[] {
  const text = ` ${q.toLowerCase()} `;
  return coins.filter((c) => {
    const sym = c.symbol.toLowerCase();
    return (
      text.includes(`$${sym}`) ||
      new RegExp(`[^a-z0-9]${sym.replace(/[^a-z0-9]/g, "")}[^a-z0-9]`).test(text) ||
      (c.name.length >= 4 && text.includes(c.name.toLowerCase()))
    );
  });
}

function findNarratives(q: string) {
  const t = q.toLowerCase();
  const words: Record<string, string[]> = {
    ai: ["ai", "agent", "artificial"],
    dog: ["dog", "dogs", "doge"],
    cat: ["cat", "cats"],
    frog: ["frog", "frogs", "pepe"],
    politics: ["political", "politics", "trump", "politifi"],
    celebrity: ["celebrity", "celeb"],
    pumpfun: ["pump.fun", "pumpfun", "pump fun"],
  };
  return NARRATIVES.filter((n) => (words[n.key] ?? []).some((w) => new RegExp(`\\b${w.replace(".", "\\.")}\\b`).test(t)));
}

const has = (q: string, ...words: string[]) => words.some((w) => q.toLowerCase().includes(w));

export function analyse(q: string, d: Dashboard): Answer {
  const coins = d.coins;
  const mentioned = findCoins(q, coins);
  const nars = findNarratives(q);
  const out: string[] = [];
  const ids = new Set<string>();

  // Compare two coins.
  if (mentioned.length >= 2 && has(q, "vs", "versus", "compare", "or ", "better")) {
    const [a, b] = mentioned;
    out.push(`**$${a.symbol} vs $${b.symbol}**`);
    out.push(line(a), line(b));
    const winner = a.meter >= b.meter ? a : b;
    const other = winner === a ? b : a;
    out.push(
      `\n$${winner.symbol} scores higher (${winner.meter} vs ${other.meter}). The gap comes mostly from ${
        ["attention", "liquidity", "narrative"].map((k) => ({ k, d: pillar(winner, k as Coin["driver"]) - pillar(other, k as Coin["driver"]) })).sort((x, y) => y.d - x.d)[0].k
      }.`,
    );
    out.push(`- $${a.symbol}: ${a.why}`, `- $${b.symbol}: ${b.why}`);
    ids.add(a.id).add(b.id);
    return { text: out.join("\n"), coinIds: [...ids] };
  }

  // One coin.
  if (mentioned.length >= 1) {
    const c = mentioned[0];
    const rank = coins.indexOf(c) + 1;
    out.push(`**$${c.symbol} · meter ${c.meter} · #${rank} on the board**`);
    out.push(c.why);
    for (const p of c.pillars) out.push(`- **${p.label} ${Math.round(p.score)}:** ${p.signals.map((s) => `${s.label.toLowerCase()} ${s.value}`).join("; ")}`);
    const news = d.news.items.filter((n) => n.coinIds.includes(c.id)).slice(0, 3);
    if (news.length) out.push(`\nIn the news: ${news.map((n) => `"${n.title}" (${n.source}, ${n.lean})`).join("; ")}.`);
    if (d.thesis.earlyMoney.includes(c.id)) out.push("\nIt is on the **early money** list: liquidity is ahead of attention.");
    if (d.thesis.hypeRisk.includes(c.id)) out.push("\nIt is on the **hype risk** list: attention is ahead of liquidity.");
    const related = coins.filter((x) => x.id !== c.id && x.narratives.some((k) => c.narratives.includes(k))).slice(0, 3);
    if (related.length) out.push(`\nSame narrative: ${related.map((r) => `$${r.symbol} (${r.meter})`).join(", ")}.`);
    ids.add(c.id);
    related.forEach((r) => ids.add(r.id));
    return { text: out.join("\n"), coinIds: [...ids] };
  }

  // A narrative.
  if (nars.length) {
    for (const n of nars) {
      const stat = d.narratives.find((x) => x.key === n.key);
      const members = coins.filter((c) => c.narratives.includes(n.key)).slice(0, 5);
      const inNews = d.news.byNarrative.find((x) => x.key === n.key);
      out.push(`**${n.label}**: category market cap ${pct(stat?.change24h)} in 24h, ${Math.round((stat?.volumeShare ?? 0) * 100)}% of meme volume on the board.`);
      if (stat?.index7d.length) out.push(`7-day price index of its coins: ${pct(stat.index7d[stat.index7d.length - 1] - 100)}.`);
      if (inNews) out.push(`News: ${inNews.count} recent headlines, leaning ${inNews.lean > 0.15 ? "bullish" : inNews.lean < -0.15 ? "bearish" : "neutral"}.`);
      if (n.tradfi) {
        const s = d.market.tradfi.leaders.find((l) => l.symbol.toLowerCase() === n.tradfi);
        if (s) out.push(`TradFi link: ${s.symbol} ${pct(s.change)} today.`);
      }
      if (members.length) {
        out.push("Top coins:");
        members.forEach((c) => {
          out.push(line(c));
          ids.add(c.id);
        });
      } else out.push("No coins from this narrative are on the board right now.");
      out.push("");
    }
    return { text: out.join("\n").trim(), coinIds: [...ids] };
  }

  if (has(q, "early", "before", "next", "accumul", "undervalued", "sleeper", "gem")) {
    const list = d.thesis.earlyMoney.map((id) => coins.find((c) => c.id === id)!).filter(Boolean);
    out.push("**Early money**: coins where liquidity and volume run ahead of attention, so money may be in before the crowd.");
    list.forEach((c) => {
      out.push(line(c));
      ids.add(c.id);
    });
    if (!list.length) out.push("Nothing fits that pattern on this refresh.");
    out.push("\nWatch for attention to catch up: a move into CoinGecko trending searches is the usual tell.");
    return { text: out.join("\n"), coinIds: [...ids] };
  }

  if (has(q, "hype", "risk", "avoid", "rug", "danger", "careful", "overvalued", "top signal")) {
    const list = d.thesis.hypeRisk.map((id) => coins.find((c) => c.id === id)!).filter(Boolean);
    const thin = d.alerts.filter((a) => a.kind === "thin");
    out.push("**Hype risk**: attention is running ahead of liquidity, so a pump is easy and an exit is hard.");
    list.forEach((c) => {
      out.push(line(c));
      ids.add(c.id);
    });
    if (!list.length) out.push("No coin fits that pattern right now.");
    thin.forEach((a) => {
      out.push(`- ${a.title}: ${a.body}`);
      if (a.coinId) ids.add(a.coinId);
    });
    return { text: out.join("\n"), coinIds: [...ids] };
  }

  if (has(q, "news", "headline", "sentiment", "x ", "twitter", "posts", "saying")) {
    const n = d.news;
    out.push(`**News lean:** ${n.bullish} bullish, ${n.bearish} bearish, ${n.neutral} neutral across ${n.items.length} headlines from ${n.sources.join(", ")}.`);
    if (n.byNarrative.length) out.push(`Most covered: ${n.byNarrative.slice(0, 3).map((x) => `${x.label} (${x.count})`).join(", ")}.`);
    const rel = n.items.filter((i) => i.relevance > 0).slice(0, 5);
    (rel.length ? rel : n.items.slice(0, 5)).forEach((i) => out.push(`- [${i.lean}] ${i.title} (${i.source})`));
    out.push("\nLatest X posts from Ansem, Murad and others are in the Voices on X panel.");
    return { text: out.join("\n"), coinIds: [] };
  }

  if (has(q, "stock", "tradfi", "nvda", "nasdaq", "s&p", "spy", "equit", "macro")) {
    const t = d.market.tradfi;
    out.push(`**TradFi:** tokenized stocks on Solana (xStocks) are ${pct(t.basketChange)} as a basket today.`);
    t.leaders.forEach((l) => out.push(`- ${l.symbol} (${l.name}): ${pct(l.change)}`));
    out.push(`\nGlobal crypto market ${pct(d.market.globalMarketCapChange)}, fear and greed ${d.market.fearGreed ? `${d.market.fearGreed.value} (${d.market.fearGreed.label})` : "n/a"}. AI coins track NVDAx most closely in the meter.`);
    return { text: out.join("\n"), coinIds: [] };
  }

  if (has(q, "top", "best", "hot", "trending", "pump", "strong", "buy", "leader", "winning")) {
    const top = coins.slice(0, 5);
    out.push("**Top of the board right now:**");
    top.forEach((c) => {
      out.push(line(c));
      ids.add(c.id);
    });
    const trending = coins.filter((c) => c.trendingRank).slice(0, 3);
    if (trending.length) out.push(`\nIn CoinGecko trending searches: ${trending.map((c) => `$${c.symbol} (#${c.trendingRank})`).join(", ")}.`);
    out.push(`\n${coins[0].why}`);
    return { text: out.join("\n"), coinIds: [...ids] };
  }

  // Default: the market thesis.
  out.push(`**${d.thesis.headline}**`);
  d.thesis.points.forEach((p) => out.push(`- ${p}`));
  out.push("\nTry asking about a coin ($WIF), a narrative (AI memes), early money, hype risk, the news or stocks.");
  return { text: out.join("\n"), coinIds: [...d.thesis.earlyMoney.slice(0, 2), ...d.thesis.hypeRisk.slice(0, 1)] };
}

/** Compact context handed to Claude when an API key is configured. */
export function contextFor(d: Dashboard) {
  return {
    updatedAt: d.updatedAt,
    thesis: d.thesis,
    market: d.market,
    narratives: d.narratives.map((n) => ({ label: n.label, change24h: n.change24h, volumeShare: +n.volumeShare.toFixed(3), coins: n.coinCount, change7d: n.index7d.length ? +(n.index7d[n.index7d.length - 1] - 100).toFixed(1) : null })),
    coins: d.coins.slice(0, 30).map((c) => ({
      id: c.id,
      symbol: c.symbol,
      meter: c.meter,
      driver: c.driver,
      attention: pillar(c, "attention"),
      liquidity: pillar(c, "liquidity"),
      narrative: pillar(c, "narrative"),
      price: c.price,
      change24h: c.change24h,
      change7d: c.change7d,
      volume24h: c.volume24h,
      narratives: c.narratives.map((k) => narrativeByKey[k].label),
      trendingRank: c.trendingRank,
      why: c.why,
    })),
    alerts: d.alerts,
    news: d.news.items.slice(0, 20).map((n) => ({ title: n.title, source: n.source, lean: n.lean, coins: n.coinIds, narratives: n.narratives, at: n.publishedAt })),
  };
}

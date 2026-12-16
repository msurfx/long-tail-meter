import Link from "next/link";
import { getDashboardCached } from "@/lib/cached";
import { rankNarratives } from "@/lib/data";
import { pct, usd } from "@/lib/format";
import { ChalkColumns, ChalkLines, ChalkRing } from "@/components/Chalk";
import CoinBoard from "@/components/CoinBoard";
import NewsFeed, { ArticleImage } from "@/components/NewsFeed";
import XVoices from "@/components/XVoices";
import DgenFeed from "@/components/DgenFeed";
import AutoRefresh from "@/components/AutoRefresh";
import AskPanel from "@/components/AskPanel";
import { LiveChange, LivePrice } from "@/components/Live";
import SolanaLogo from "@/components/SolanaLogo";
import TopPicks from "@/components/TopPicks";
import LiveMovers from "@/components/LiveMovers";
import ViewTabs from "@/components/ViewTabs";
import EcosystemView from "@/components/Ecosystem";
import TrackRecord from "@/components/TrackRecord";
import TopGainers from "@/components/TopGainers";
import { getEcosystem } from "@/lib/ecosystem";
import { getTrackRecord } from "@/lib/trackRecord";
import { getGainers } from "@/lib/gainers";
import ThemeToggle from "@/components/ThemeToggle";
import {
  Activity, AlertTriangle, CalendarDays, Globe, ListOrdered, ArrowRight, ArrowUpRight, Bot, Compass, Crown, Droplets, Eye, Flame, Gauge, Layers,
  LineChart, Newspaper, PieChart, RefreshCw, Rocket, Target, TrendingUp, Trophy, BellRing, Landmark, BarChart3,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Attribution, Card, CardTitle, Change, CoinLink, PILLAR_COLORS, PILLAR_STROKES, TokenImg } from "@/components/ui";
import type { Alert, Coin } from "@/lib/types";

export const revalidate = 120;

const ALERT_STYLE: Record<Alert["kind"], { bg: string; Icon: LucideIcon }> = {
  narrative: { bg: "#b388ff", Icon: Layers },
  spike: { bg: "#ff5c8a", Icon: TrendingUp },
  trending: { bg: "#ffd166", Icon: Flame },
  buyers: { bg: "#14f195", Icon: ArrowUpRight },
  turnover: { bg: "#4cc9f0", Icon: RefreshCw },
  thin: { bg: "#ff9f45", Icon: AlertTriangle },
};

const PILLAR_ICON = { attention: Eye, liquidity: Droplets, narrative: Compass } as const;

export default async function Home() {
  const d = await getDashboardCached();
  const { coins, market, narratives } = d;

  if (!coins.length) {
    return (
      <Card fill="#ffd166" className="max-w-xl mx-auto mt-20">
        <CardTitle>The board is empty right now</CardTitle>
        <p>CoinGecko did not return data, most likely a rate limit. Add a free CoinGecko Demo API key (see the README) and refresh in a minute.</p>
      </Card>
    );
  }

  const [eco, record, gainers] = await Promise.all([
    getEcosystem(d.news.items).catch(() => ({ sectors: [], leader: null, why: "", coinsTracked: 0 })),
    getTrackRecord(new Map(coins.map((c) => [c.id, c.price])), market.sol?.price ?? null),
    getGainers(),
  ]);
  const top = coins[0];
  const liveNarratives = narratives.filter((n) => n.coinCount > 0);
  const hotNarrative = [...liveNarratives].filter((n) => n.change24h != null).sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0))[0];
  const chartNarratives = [...liveNarratives].sort((a, b) => b.coinCount - a.coinCount).slice(0, 4).filter((n) => n.index7d.length > 2);
  const byPillar = (k: Coin["driver"]) =>
    [...coins].sort((a, b) => (b.pillars.find((p) => p.key === k)?.score ?? 0) - (a.pillars.find((p) => p.key === k)?.score ?? 0)).slice(0, 10);
  const voted = coins.filter((c) => c.sentimentUp != null);
  const bullish = voted.length ? voted.reduce((a, c) => a + (c.sentimentUp ?? 0), 0) / voted.length : null;
  const fg = market.fearGreed;

  // Narrative of the day: the 40/40/20 blend from rankNarratives (the thesis uses the same pick), with the numbers and stories behind it.
  const nod = hotNarrative
    ? (() => {
        const byMove = [...liveNarratives].filter((x) => x.change24h != null).sort((x, y) => (y.change24h ?? 0) - (x.change24h ?? 0));
        const byVol = [...liveNarratives].sort((x, y) => y.volumeShare - x.volumeShare);
        const ranked = rankNarratives(narratives, d.news);
        const n = ranked[0];
        const runnerUp = ranked[1] ?? null;
        const moveRank = byMove.findIndex((x) => x.key === n.key) + 1;
        const volRank = byVol.findIndex((x) => x.key === n.key) + 1;
        const idx = n.index7d;
        const week = idx.length > 1 ? idx[idx.length - 1] - 100 : null;
        const members = coins.filter((c) => c.narratives.includes(n.key));
        const leaders = [...members].sort((x, y) => y.meter - x.meter).slice(0, 4);
        const press = d.news.byNarrative.find((x) => x.key === n.key);
        const memberIds = new Set(members.map((c) => c.id));
        const allArticles = [
          ...d.news.items.filter((i) => i.narratives.includes(n.key)),
          ...d.news.items.filter((i) => !i.narratives.includes(n.key) && i.coinIds.some((id) => memberIds.has(id))),
        ];
        // When no story names the narrative, show the most relevant recent Solana and meme stories instead, clearly labelled.
        const articles = allArticles.length ? allArticles.slice(0, 3) : [...d.news.items].filter((i) => i.relevance > 0).sort((a, b) => b.relevance - a.relevance).slice(0, 3);
        const articlesAreFallback = allArticles.length === 0;
        const gap = runnerUp?.change24h != null && n.change24h != null ? n.change24h - runnerUp.change24h : null;
        const mood = (market.globalMarketCapChange ?? 0) < 0 && (n.change24h ?? 0) > (market.globalMarketCapChange ?? 0) ? "while the wider market is red" : "with the wider market";
        const why = [
          `${n.label} leads Solana memes today on a blend of price move, share of volume and news flow.`,
          `Its coins moved ${pct(n.change24h)} in 24h ${mood} (global ${pct(market.globalMarketCapChange)})${moveRank === 1 ? ", the best move of any narrative" : `, #${moveRank} by price move`}.`,
          gap != null && runnerUp && gap > 0 ? `That is ${gap.toFixed(1)} points better than ${runnerUp.label}.` : "",
          `It carries ${(n.volumeShare * 100).toFixed(0)}% of meme volume on the board${volRank === 1 ? ", the most of any narrative" : `, #${volRank} by volume`}, across ${n.coinCount} coins.`,
          allArticles.length ? `${allArticles.length} recent ${allArticles.length === 1 ? "story mentions" : "stories mention"} it or its coins.` : "No stories mention it yet, so this is a market-led move, not a news-led one.",
        ].filter(Boolean).join(" ");
        const metrics = [
          { label: "24h move", value: pct(n.change24h), note: `rank ${moveRank} of ${byMove.length}` },
          { label: "Volume share", value: `${(n.volumeShare * 100).toFixed(1)}%`, note: `rank ${volRank} of ${byVol.length}` },
          { label: "7d trend", value: week != null ? pct(week) : "–", note: "member coin index" },
          { label: "In the news", value: String(allArticles.length), note: press ? (press.lean > 0.15 ? "leaning bullish" : press.lean < -0.15 ? "leaning bearish" : "neutral lean") : allArticles.length ? "via its coins" : "no stories" },
        ];
        return { n, why, metrics, leaders, articles, articlesAreFallback, runnerUp };
      })()
    : null;
  const newsTotal = d.news.bullish + d.news.bearish + d.news.neutral || 1;
  const today = new Date(d.updatedAt).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="flex flex-col gap-8 max-w-[1500px] mx-auto">
      {/* Masthead */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-3 lg:hidden mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" width={30} height={30} className="rounded-lg" />
            <span className="font-chalk text-xl">SolWired Daily</span>
          </div>
          <div className="eyebrow mb-2 flex flex-wrap items-center gap-2">
            <span className="live-dot" />
            <CalendarDays className="w-3.5 h-3.5" />
            {today}
            <span className="text-white/30">|</span>
            <span className="inline-flex items-center gap-1.5 normal-case tracking-normal">
              SOL {market.sol ? <LivePrice id="solana" initial={market.sol.price} digits={2} /> : "–"}
              <LiveChange id="solana" initial={market.sol?.change24h ?? null} />
            </span>
          </div>
          <h1 className="font-chalk text-3xl md:text-4xl leading-tight">
            <span className="glitch" data-text="Live,">Live,</span> deeper intel on <span className="sol-text">Solana memes</span>
          </h1>
        </div>
        <div className="text-right text-xs opacity-80 flex flex-col items-end gap-1.5">
          <ThemeToggle />
          <div>Updated {new Date(d.updatedAt).toUTCString().slice(17, 22)} UTC · refreshes every 2 min</div>
          <Attribution />
        </div>
      </header>

      <AutoRefresh seconds={120} />
      <ViewTabs eco={<EcosystemView eco={eco} />}>
        <TopGainers data={gainers} board={Object.fromEntries(coins.map((c) => [c.id, c.meter]))} />
      {/* Narrative of the day + market tiles */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card fill="#ffd166" badge={1} className="xl:col-span-8 nod-card" data-only="news">
          <div className="eyebrow flex items-center gap-1.5"><Trophy className="w-3.5 h-3.5" /> Narrative of the day</div>
          {nod ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-5 mt-1">
              <div className="lg:col-span-3 flex flex-col gap-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="font-chalk text-4xl md:text-5xl leading-none sol-text">{nod.n.label}</div>
                  <Change v={nod.n.change24h} className="mb-1" />
                </div>
                <p className="text-sm text-white/80 leading-relaxed">{nod.why}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {nod.metrics.map((m) => (
                    <div key={m.label} className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2">
                      <div className="text-[10px] uppercase tracking-wider text-white/50">{m.label}</div>
                      <div className="mono text-base font-semibold mt-0.5">{m.value}</div>
                      <div className="text-[10px] text-white/50">{m.note}</div>
                    </div>
                  ))}
                </div>
                {nod.leaders.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-white/50">Leading coins</span>
                    {nod.leaders.map((c) => (
                      <Link key={c.id} href={`/coin/${c.id}`} className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-xs font-semibold hover:bg-white/10">
                        <TokenImg src={c.image} symbol={c.symbol} size={18} />
                        {c.symbol}
                        <Change v={c.change24h} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              <div className="lg:col-span-2 flex flex-col gap-2">
                <div className="text-[11px] uppercase tracking-wider text-white/50 flex items-center gap-1.5"><Newspaper className="w-3.5 h-3.5" /> The story behind it</div>
                {nod.articlesAreFallback && <p className="text-xs text-white/60">No story names {nod.n.label} on this refresh, so the call rests on the market numbers. {nod.articles.length ? "The closest Solana meme stories right now:" : ""}</p>}
                {nod.articles.map((art) => (
                  <a key={art.url} href={art.url} target="_blank" rel="noreferrer" className="group flex gap-3 rounded-lg border border-white/10 bg-white/[0.04] p-2 hover:bg-white/10 transition">
                    <div className="w-20 h-14 rounded-md overflow-hidden shrink-0">
                      <ArticleImage src={art.image} source={art.source} tint="#9945ff" small />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold leading-snug line-clamp-2 group-hover:underline">{art.title}</div>
                      <div className="text-[11px] text-white/50 mt-0.5 flex items-center gap-1">{art.source} · {art.lean} <ArrowUpRight className="w-3 h-3" /></div>
                    </div>
                  </a>
                ))}
                {nod.runnerUp && (
                  <p className="text-[11px] text-white/55 mt-1">
                    Next in line: {nod.runnerUp.label} ({pct(nod.runnerUp.change24h)} in 24h, {(nod.runnerUp.volumeShare * 100).toFixed(0)}% of volume). Ranked on 40% price move, 40% share of volume and 20% news flow.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="text-2xl font-bold">No clear leader</div>
          )}
        </Card>
        <div className="xl:col-span-4 grid grid-cols-2 gap-5 top-tiles content-start" data-only="markets">
        <Card fill="#b388ff" className="col-span-2 !p-4">
          <div className="eyebrow flex items-center gap-1.5"><Crown className="w-3.5 h-3.5" /> Top of the board</div>
          <div className="flex items-center gap-3 mt-2">
            <TokenImg src={top.image} symbol={top.symbol} size={44} href={`/coin/${top.id}`} />
            <div>
              <div className="font-black text-2xl">{top.symbol}</div>
              <div className="text-sm flex items-center gap-2">Meter {top.meter} <LivePrice id={top.id} initial={top.price} className="mono" /> <LiveChange id={top.id} initial={top.change24h} /></div>
            </div>
          </div>
          <p className="text-sm mt-2 line-clamp-3">{top.why}</p>
          <Link href={`/coin/${top.id}`} className="inline-block mt-3 pill bg-[#9945ff]! text-white!">
            Open {top.symbol} <ArrowRight className="inline w-3.5 h-3.5" />
          </Link>
        </Card>
        <Card className="!p-4">
          <div className="text-xs opacity-70">Solana meme market cap</div>
          <div className="text-2xl font-bold">{usd(market.memeMarketCap)}</div>
          <Change v={market.memeMarketCapChange} className="mt-1 inline-block" />
        </Card>
        <Card className="!p-4">
          <div className="text-xs opacity-70">Solana meme volume 24h</div>
          <div className="text-2xl font-bold">{usd(market.memeVolume24h)}</div>
          <div className="text-xs opacity-70 mt-1">vol / mcap {market.memeVolume24h && market.memeMarketCap ? `${((market.memeVolume24h / market.memeMarketCap) * 100).toFixed(0)}%` : "–"}</div>
        </Card>
        <Card className="flex items-center gap-3 !p-4">
          {fg ? <ChalkRing value={fg.value} size={58} color={fg.value < 40 ? "#ff8fab" : fg.value > 60 ? "#14f195" : "#ffd166"} /> : null}
          <div>
            <div className="text-xs opacity-70">Fear and greed</div>
            <div className="font-bold capitalize">{fg?.label ?? "–"}</div>
            <div className="text-xs opacity-70">Global mcap {pct(market.globalMarketCapChange)}</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3 !p-4">
          <SolanaLogo size={34} />
          <div>
            <div className="text-xs opacity-70">SOL price</div>
            <div className="text-2xl font-bold">{market.sol ? <LivePrice id="solana" initial={market.sol.price} digits={2} /> : "–"}</div>
            <LiveChange id="solana" initial={market.sol?.change24h ?? null} />
          </div>
        </Card>
        </div>
      </div>

      {/* Meter AI chat */}
      <Card fill="#14f195" id="ask">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="grid place-items-center w-9 h-9 rounded-xl sol-gradient text-black"><Bot className="w-5 h-5" /></div>
            <div>
              <div className="font-chalk text-lg leading-tight">Meter AI</div>
              <div className="text-xs text-white/55">Ask the board anything: coins, narratives, news, the market</div>
            </div>
          </div>
          <span className="flex items-center gap-1.5 text-[11px] mono text-[#14f195]"><span className="live-dot" />online</span>
        </div>
        <AskPanel />
      </Card>

      {/* Front page: news + crypto briefing */}
      <Card id="feed" data-only="news">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
          <div>
            <div className="eyebrow flex items-center gap-1.5"><Newspaper className="w-3.5 h-3.5" /> The front page</div>
            <h2 className="font-chalk text-2xl leading-tight">Crypto today, and what it means for Solana memes</h2>
          </div>
          <span className="text-xs text-white/55">{d.news.items.length} stories from {d.news.sources.join(", ")}</span>
        </div>
        <NewsFeed
          news={d.news}
          coins={coins.map((c) => ({ id: c.id, symbol: c.symbol, image: c.image }))}
          briefing={
            <>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="eyebrow flex items-center gap-1.5 mb-2"><Globe className="w-3.5 h-3.5" /> Market briefing</div>
                <div className="font-chalk text-lg leading-snug">{d.thesis.headline}</div>
                <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
                  <div>
                    <dt className="text-[11px] text-white/50">Global crypto, 24h</dt>
                    <dd><Change v={market.globalMarketCapChange} /></dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-white/50">Fear and greed</dt>
                    <dd className="font-semibold capitalize">{fg ? `${fg.value} · ${fg.label}` : "–"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-white/50">Solana memes, 24h</dt>
                    <dd><Change v={market.memeMarketCapChange} /></dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-white/50">xStocks basket, 24h</dt>
                    <dd><Change v={market.tradfi.basketChange} /></dd>
                  </div>
                </dl>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="eyebrow flex items-center gap-1.5 mb-2"><Gauge className="w-3.5 h-3.5" /> How the news leans</div>
                <div className="flex h-2.5 rounded-full overflow-hidden bg-white/10">
                  <div style={{ width: `${(d.news.bullish / newsTotal) * 100}%`, background: "#14f195" }} />
                  <div style={{ width: `${(d.news.neutral / newsTotal) * 100}%`, background: "#8b8fa3" }} />
                  <div style={{ width: `${(d.news.bearish / newsTotal) * 100}%`, background: "#ff5c8a" }} />
                </div>
                <div className="flex justify-between text-[11px] text-white/60 mt-1.5 mono">
                  <span>{d.news.bullish} bullish</span>
                  <span>{d.news.neutral} neutral</span>
                  <span>{d.news.bearish} bearish</span>
                </div>
                {d.news.byNarrative.length > 0 && (
                  <div className="mt-4">
                    <div className="text-[11px] text-white/50 mb-1.5">Narratives in the news</div>
                    <div className="flex flex-wrap gap-1.5">
                      {d.news.byNarrative.map((n) => (
                        <span key={n.key} className="pill" style={{ color: n.color, borderColor: `${n.color}99` }}>
                          {n.label} · {n.count}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="eyebrow flex items-center gap-1.5 mb-2"><Activity className="w-3.5 h-3.5" /> Voices on X</div>
                <XVoices posts={d.news.posts} />
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="eyebrow flex items-center gap-1.5 mb-2"><Newspaper className="w-3.5 h-3.5" /> DGen News, live on X</div>
                <DgenFeed />
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="eyebrow flex items-center gap-1.5 mb-2"><ListOrdered className="w-3.5 h-3.5" /> The takeaways</div>
                <ol className="flex flex-col gap-2.5 text-[13px] text-white/80">
                  {d.thesis.points.slice(0, 4).map((pt, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="mono text-[#14f195] text-xs mt-0.5">{String(i + 1).padStart(2, "0")}</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          }
        />
      </Card>

      {/* Top picks, horizontal */}
        <Card fill="#14f195" id="picks" data-only="markets">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="eyebrow flex items-center gap-1.5"><Target className="w-3.5 h-3.5" /> Top picks</div>
              <div className="font-chalk text-lg">The calls, and the posts behind them</div>
            </div>
            <span className="flex items-center gap-1.5 text-[11px] mono text-[#14f195]"><span className="live-dot" />live</span>
          </div>
          <TopPicks picks={d.picks} coins={coins} />
        </Card>

      <TrackRecord record={record} />

      {/* Thesis + AI */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-12" fill="#b388ff" id="thesis">
          <div className="eyebrow flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" /> Market thesis right now</div>
          <h2 className="font-chalk text-2xl md:text-3xl leading-tight mt-2">{d.thesis.headline}</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {d.thesis.points.map((p, i) => (
              <li key={i} className="flex gap-2">
                <ArrowRight className="w-4 h-4 mt-0.5 text-[#9945ff] shrink-0" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            {(
              [
                ["Early money", "Liquidity running ahead of attention: money is in before the crowd.", d.thesis.earlyMoney, "#14f195", Rocket],
                ["Hype risk", "Attention running ahead of liquidity: easy to pump, hard to exit.", d.thesis.hypeRisk, "#ff5c8a", AlertTriangle],
              ] as const
            ).map(([title, sub, ids, bg, Icon]) => (
              <div key={title} className="rounded-2xl border p-3" style={{ background: `${bg}10`, borderColor: `${bg}44` }}>
                <div className="font-bold flex items-center gap-1.5"><Icon className="w-4 h-4" style={{ color: bg }} />{title}</div>
                <div className="text-xs opacity-75 mb-2">{sub}</div>
                <div className="flex flex-wrap gap-2">
                  {ids.length === 0 && <span className="text-xs opacity-70">None on the board right now.</span>}
                  {ids.map((id) => {
                    const c = coins.find((x) => x.id === id)!;
                    return (
                      <Link key={id} href={`/coin/${id}`} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-sm font-bold hover:-translate-y-0.5 transition">
                        <TokenImg src={c.image} symbol={c.symbol} size={20} />
                        {c.symbol}
                        <span className="opacity-60 font-medium">{c.meter}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Meter leaders with live price action */}
      <Card data-only="markets" id="movers">
        <CardTitle icon={BarChart3} sub="Top 10 by meter score with live price, and the move over the last 1 and 5 minutes">Meter leaders, live</CardTitle>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
          <ChalkColumns items={coins.slice(0, 10).map((c) => ({ id: c.id, label: c.symbol, value: c.meter, color: PILLAR_COLORS[c.driver], image: c.image }))} />
          <div className="flex gap-3 text-xs mt-1">
            {(["attention", "liquidity", "narrative"] as const).map((k) => (
              <span key={k} className="flex items-center gap-1 capitalize">
                <span className="inline-block w-3 h-3 rounded-sm border border-white/10" style={{ background: PILLAR_COLORS[k] }} />
                {k}-led
              </span>
            ))}
          </div>
          </div>
          <div className="lg:col-span-7">
            <LiveMovers
              rows={coins.slice(0, 10).map((c) => ({
                id: c.id, symbol: c.symbol, image: c.image, meter: c.meter, price: c.price, change24h: c.change24h,
                color: PILLAR_STROKES[c.driver], trending: c.trendingRank != null || c.trendingPool,
              }))}
            />
          </div>
        </div>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12" data-only="markets">
        <Card className="xl:col-span-7">
          <CardTitle icon={LineChart} sub="Average 7-day price of each narrative's coins on the board, rebased to 100">Narrative trend, 7 days</CardTitle>
          {chartNarratives.length ? (
            <>
              <ChalkLines
                series={chartNarratives.map((n) => ({ values: n.index7d, color: n.color, label: n.label }))}
                baseline={100}
                labels={["7d ago", "", "", "now"]}
              />
              <div className="flex flex-wrap gap-3 mt-2 text-xs">
                {chartNarratives.map((n) => (
                  <span key={n.key} className="flex items-center gap-1">
                    <span className="inline-block w-3 h-3 rounded-full border border-white/10" style={{ background: n.color }} />
                    {n.label} {pct(n.index7d[n.index7d.length - 1] - 100)}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="opacity-70">Not enough price history yet.</p>
          )}
        </Card>
        <Card className="xl:col-span-5">
          <CardTitle icon={PieChart} sub="Each narrative's share of 24h volume across the board">Share of volume</CardTitle>
          <div className="flex flex-col gap-2">
            {[...liveNarratives].sort((a, b) => b.volumeShare - a.volumeShare).map((n) => (
              <div key={n.key} className="text-sm">
                <div className="flex justify-between">
                  <span>{n.label}</span>
                  <span className="font-bold">{(n.volumeShare * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 border border-white/10 overflow-hidden">
                  <div className="h-full" style={{ width: `${Math.max(2, n.volumeShare * 100)}%`, background: n.color }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <div className="font-chalk text-base leading-none mb-1">Community mood</div>
            {bullish != null ? (
              <>
                <div className="flex h-4 rounded-full overflow-hidden border border-white/10">
                  <div style={{ width: `${bullish}%`, background: "#14f195" }} />
                  <div style={{ width: `${100 - bullish}%`, background: "#ff8fab" }} />
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span>Bullish {bullish.toFixed(0)}%</span>
                  <span>Bearish {(100 - bullish).toFixed(0)}%</span>
                </div>
                <p className="text-[11px] opacity-60 mt-1">Average CoinGecko sentiment votes across {voted.length} coins</p>
              </>
            ) : (
              <p className="text-xs opacity-60">No sentiment votes yet.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Why traders use it */}
      <Card fill="#9945ff" data-only="all">
        <div className="eyebrow flex items-center gap-1.5"><Target className="w-3.5 h-3.5" /> Why SolWired Daily</div>
        <p className="opacity-75 mt-2 max-w-2xl">
            Meme coins move on narratives, and by the time a pump reaches your timeline you are often the exit liquidity. SolWired Daily puts attention, real money flow and the wider story on one screen, so you can tell hype from real flow in seconds.
          </p>
          <div className="mt-4 grid sm:grid-cols-3 gap-3 max-w-3xl text-xs">
            {[
              ["01 · Problem", "Hype, money flow and macro live on different sites, so traders find out late."],
              ["02 · Signal", "One 0–100 meter per coin from attention, liquidity and narrative, with the reason."],
              ["03 · Edge", "Catch money arriving before the crowd and skip hype with no liquidity behind it."],
            ].map(([t, b]) => (
              <div key={t} className="border-l-2 border-[#9945ff] pl-3">
                <div className="mono text-[#14f195]">{t}</div>
                <div className="text-white/60 mt-0.5">{b}</div>
              </div>
            ))}
          </div>
      </Card>

      {/* Leaderboards per pillar */}
      <div id="leaderboards" data-only="markets" className="grid grid-cols-1 gap-6 lg:grid-cols-3 pt-3">
        {(
          [
            ["attention", "Top attention", "Trending searches, sentiment votes, watchlists"],
            ["liquidity", "Top liquidity", d.hasKey ? "Pool liquidity, DEX volume, turnover, buys vs sells" : "Volume and turnover"],
            ["narrative", "Top narrative", "Category momentum, market mood, xStocks"],
          ] as const
        ).map(([k, title, sub], idx) => (
          <Card key={k} badge={idx + 1} fill={PILLAR_COLORS[k]}>
            <CardTitle icon={PILLAR_ICON[k]} sub={sub}>{title}</CardTitle>
            <ol className="flex flex-col gap-1.5">
              {byPillar(k).map((c, i) => {
                const s = Math.round(c.pillars.find((p) => p.key === k)?.score ?? 0);
                return (
                  <li key={c.id} className="flex items-center gap-2 text-sm">
                    <span className="w-5 text-right font-bold opacity-60">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <CoinLink coin={c} size={22} showName />
                    </div>
                    <div className="w-20 h-2.5 rounded-full bg-white/10 border border-white/10 overflow-hidden hidden sm:block">
                      <div className="h-full" style={{ width: `${s}%`, background: PILLAR_STROKES[k] }} />
                    </div>
                    <span className="w-8 text-right font-black">{s}</span>
                  </li>
                );
              })}
            </ol>
          </Card>
        ))}
      </div>

      {/* Coins + alerts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12" data-only="markets">
        <Card id="coins" className="xl:col-span-9">
          <CardTitle icon={Gauge} sub="Filter by narrative, by what is driving the move, or by a TradFi link. Click a coin to see why it trended.">Solana meme board</CardTitle>
          <CoinBoard coins={coins} />
        </Card>
        <div className="xl:col-span-3 flex flex-col gap-6">
          <Card id="alerts">
            <CardTitle icon={BellRing} sub="Signals firing on the latest refresh">Live alerts</CardTitle>
            <div className="flex flex-col gap-3">
              {d.alerts.length === 0 && <p className="text-sm opacity-70">Quiet board. Nothing is firing right now.</p>}
              {d.alerts.map((a, i) => {
                const st = ALERT_STYLE[a.kind];
                const coin = a.coinId ? coins.find((c) => c.id === a.coinId) : undefined;
                const inner = (
                  <div className="rounded-xl border p-3 hover:bg-white/5 transition" style={{ background: `${st.bg}12`, borderColor: `${st.bg}44` }}>
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <st.Icon className="w-4 h-4 shrink-0" style={{ color: st.bg }} />
                      {coin && <TokenImg src={coin.image} symbol={coin.symbol} size={20} />}
                      {a.title}
                    </div>
                    <div className="text-xs mt-0.5">{a.body}</div>
                  </div>
                );
                return a.coinId ? (
                  <Link key={i} href={`/coin/${a.coinId}`}>
                    {inner}
                  </Link>
                ) : (
                  <div key={i}>{inner}</div>
                );
              })}
            </div>
          </Card>
          <Card fill="#4cc9f0">
            <CardTitle icon={Landmark} sub="Tokenized stocks on Solana, the TradFi signal in the Narrative pillar">Stonks check</CardTitle>
            {market.tradfi.leaders.length ? (
              <ul className="flex flex-col gap-2 text-sm">
                {market.tradfi.leaders.map((s) => (
                  <li key={s.symbol} className="flex items-center gap-2">
                    <TokenImg src={s.image} symbol={s.symbol} size={22} href={`https://www.coingecko.com/en/coins/${s.id}`} />
                    <span className="font-bold">{s.symbol}</span>
                    <span className="truncate opacity-70 flex-1">{s.name}</span>
                    <Change v={s.change} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm">xStocks data is not available on this refresh.</p>
            )}
            <div className="text-xs mt-3">Basket 24h: {pct(market.tradfi.basketChange)}</div>
          </Card>
        </div>
      </div>

      </ViewTabs>

      <footer className="card flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
        <span className="flex items-center gap-2">
          <SolanaLogo size={20} /> Built on Solana · Solana onchain data via CoinGecko
        </span>
        <span className="opacity-70">{d.hasKey ? "Onchain pools on" : "Onchain pools off: add a CoinGecko Demo key"} · {coins.length} coins scored</span>
        <Attribution />
      </footer>
    </div>
  );
}


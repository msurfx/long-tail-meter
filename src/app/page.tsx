import Link from "next/link";
import { getDashboardCached } from "@/lib/cached";
import { pct, usd } from "@/lib/format";
import { ChalkColumns, ChalkLines, ChalkRing } from "@/components/Chalk";
import CoinBoard from "@/components/CoinBoard";
import NewsFeed from "@/components/NewsFeed";
import XVoices from "@/components/XVoices";
import SolanaLogo from "@/components/SolanaLogo";
import { Attribution, Card, CardTitle, Change, CoinLink, PILLAR_COLORS, PILLAR_STROKES, TokenImg } from "@/components/ui";
import type { Alert, Coin } from "@/lib/types";

export const revalidate = 300;

const ALERT_STYLE: Record<Alert["kind"], { bg: string; icon: string }> = {
  narrative: { bg: "#e6dcff", icon: "◆" },
  spike: { bg: "#ffd6e7", icon: "▲" },
  trending: { bg: "#fff1b8", icon: "★" },
  buyers: { bg: "#c9f7df", icon: "＋" },
  turnover: { bg: "#cfe8ff", icon: "↻" },
  thin: { bg: "#ffe0c2", icon: "!" },
};

export default async function Home() {
  const d = await getDashboardCached();
  const { coins, market, narratives } = d;

  if (!coins.length) {
    return (
      <Card fill="#fff1b8" className="max-w-xl mx-auto mt-20">
        <CardTitle>The board is empty right now</CardTitle>
        <p>CoinGecko did not return data, most likely a rate limit. Add a free CoinGecko Demo API key (see the README) and refresh in a minute.</p>
      </Card>
    );
  }

  const top = coins[0];
  const liveNarratives = narratives.filter((n) => n.coinCount > 0);
  const hotNarrative = [...liveNarratives].filter((n) => n.change24h != null).sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0))[0];
  const chartNarratives = [...liveNarratives].sort((a, b) => b.coinCount - a.coinCount).slice(0, 4).filter((n) => n.index7d.length > 2);
  const byPillar = (k: Coin["driver"]) =>
    [...coins].sort((a, b) => (b.pillars.find((p) => p.key === k)?.score ?? 0) - (a.pillars.find((p) => p.key === k)?.score ?? 0)).slice(0, 10);
  const voted = coins.filter((c) => c.sentimentUp != null);
  const bullish = voted.length ? voted.reduce((a, c) => a + (c.sentimentUp ?? 0), 0) / voted.length : null;
  const fg = market.fearGreed;

  return (
    <div className="flex flex-col gap-8 max-w-[1500px] mx-auto">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 lg:hidden mb-2">
            <SolanaLogo size={28} />
            <span className="font-chalk text-xl">Narrative Meter</span>
          </div>
          <h1 className="font-chalk text-3xl md:text-5xl leading-tight">
            Why is that <span className="sol-text">Solana meme</span> pumping?
          </h1>
          <p className="opacity-75 mt-2 max-w-2xl">
            Meme coins move on narratives, and by the time a pump reaches your timeline you are often the exit liquidity. Narrative Meter puts attention, real money flow and the wider story on one screen, so you can tell hype from real flow in seconds.
          </p>
        </div>
        <div className="text-right text-xs opacity-80">
          <div>Updated {new Date(d.updatedAt).toUTCString().slice(17, 22)} UTC · refreshes every 5 min</div>
          <Attribution />
        </div>
      </header>

      {/* KPI tiles */}
      <div className="grid gap-5 grid-cols-2 md:grid-cols-3 xl:grid-cols-6 pt-3">
        <Card fill="#fff1b8" badge={1} className="col-span-2">
          <div className="text-xs font-bold uppercase tracking-widest">Narrative of the day</div>
          {hotNarrative ? (
            <>
              <div className="font-black text-4xl md:text-5xl leading-tight text-[#7a2cf0]">{hotNarrative.label}</div>
              <div className="mt-1 flex items-center gap-2 text-sm">
                <Change v={hotNarrative.change24h} /> category market cap in 24h · {Math.round(hotNarrative.volumeShare * 100)}% of meme volume on the board
              </div>
            </>
          ) : (
            <div className="text-2xl font-bold">No clear leader</div>
          )}
        </Card>
        <Card badge={2}>
          <div className="text-xs opacity-70">Solana meme market cap</div>
          <div className="text-2xl font-bold">{usd(market.memeMarketCap)}</div>
          <Change v={market.memeMarketCapChange} className="mt-1 inline-block" />
        </Card>
        <Card badge={3}>
          <div className="text-xs opacity-70">Solana meme volume 24h</div>
          <div className="text-2xl font-bold">{usd(market.memeVolume24h)}</div>
          <div className="text-xs opacity-70 mt-1">vol / mcap {market.memeVolume24h && market.memeMarketCap ? `${((market.memeVolume24h / market.memeMarketCap) * 100).toFixed(0)}%` : "–"}</div>
        </Card>
        <Card badge={4} className="flex items-center gap-3">
          {fg ? <ChalkRing value={fg.value} size={70} color={fg.value < 40 ? "#ff8fab" : fg.value > 60 ? "#14f195" : "#ffd166"} /> : null}
          <div>
            <div className="text-xs opacity-70">Fear and greed</div>
            <div className="font-bold capitalize">{fg?.label ?? "–"}</div>
            <div className="text-xs opacity-70">Global mcap {pct(market.globalMarketCapChange)}</div>
          </div>
        </Card>
        <Card badge={5} className="flex items-center gap-3">
          <SolanaLogo size={34} />
          <div>
            <div className="text-xs opacity-70">SOL price</div>
            <div className="text-2xl font-bold">{usd(market.sol?.price ?? null)}</div>
            <Change v={market.sol?.change24h} />
          </div>
        </Card>
      </div>


      {/* Thesis + why traders use this */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8" fill="#e6dcff">
          <div className="text-xs font-bold uppercase tracking-[0.25em]">Market thesis right now</div>
          <h2 className="font-chalk text-2xl md:text-3xl leading-tight mt-2 text-[#5b17c9]">{d.thesis.headline}</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {d.thesis.points.map((p, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1 inline-block w-2 h-2 rounded-full bg-[#9945ff] shrink-0" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            {(
              [
                ["Early money", "Liquidity running ahead of attention: money is in before the crowd.", d.thesis.earlyMoney, "#c9f7df"],
                ["Hype risk", "Attention running ahead of liquidity: easy to pump, hard to exit.", d.thesis.hypeRisk, "#ffd6e7"],
              ] as const
            ).map(([title, sub, ids, bg]) => (
              <div key={title} className="rounded-2xl border-2 border-black p-3 shadow-[3px_3px_0_#000]" style={{ background: bg }}>
                <div className="font-bold">{title}</div>
                <div className="text-xs opacity-75 mb-2">{sub}</div>
                <div className="flex flex-wrap gap-2">
                  {ids.length === 0 && <span className="text-xs opacity-70">None on the board right now.</span>}
                  {ids.map((id) => {
                    const c = coins.find((x) => x.id === id)!;
                    return (
                      <Link key={id} href={`/coin/${id}`} className="flex items-center gap-1.5 rounded-full border-2 border-black bg-white px-2 py-0.5 text-sm font-bold hover:-translate-y-0.5 transition">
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
        <Card className="xl:col-span-4">
          <div className="text-xs font-bold uppercase tracking-[0.25em] opacity-80">Why traders use this</div>
          <ol className="mt-3 flex flex-col gap-3 text-sm">
            <li>
              <div className="font-bold">The problem</div>
              <div className="opacity-80">Meme coins pump on stories that spread faster than charts. Hype, real money and the macro mood live on different sites, so most traders find out late.</div>
            </li>
            <li>
              <div className="font-bold">What the meter does</div>
              <div className="opacity-80">It scores every Solana meme coin on attention, liquidity and narrative, and says in one sentence why it is moving.</div>
            </li>
            <li>
              <div className="font-bold">The edge</div>
              <div className="opacity-80">Spot money arriving before the crowd, avoid hype with no liquidity behind it, and find the next coin in a narrative that is already running.</div>
            </li>
          </ol>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardTitle sub="Average 7-day price of each narrative's coins on the board, rebased to 100">Narrative trend, 7 days</CardTitle>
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
                    <span className="inline-block w-3 h-3 rounded-full border border-black" style={{ background: n.color }} />
                    {n.label} {pct(n.index7d[n.index7d.length - 1] - 100)}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="opacity-70">Not enough price history yet.</p>
          )}
        </Card>
        <Card className="xl:col-span-4">
          <CardTitle sub="Top 10 coins by meter score, coloured by the pillar driving them">Meter leaders</CardTitle>
          <ChalkColumns items={coins.slice(0, 10).map((c) => ({ id: c.id, label: c.symbol, value: c.meter, color: PILLAR_COLORS[c.driver], image: c.image }))} />
          <div className="flex gap-3 text-xs mt-1">
            {(["attention", "liquidity", "narrative"] as const).map((k) => (
              <span key={k} className="flex items-center gap-1 capitalize">
                <span className="inline-block w-3 h-3 rounded-sm border border-black" style={{ background: PILLAR_COLORS[k] }} />
                {k}-led
              </span>
            ))}
          </div>
        </Card>
        <Card className="xl:col-span-3">
          <CardTitle sub="Each narrative's share of 24h volume across the board">Share of volume</CardTitle>
          <div className="flex flex-col gap-2">
            {[...liveNarratives].sort((a, b) => b.volumeShare - a.volumeShare).map((n) => (
              <div key={n.key} className="text-sm">
                <div className="flex justify-between">
                  <span>{n.label}</span>
                  <span className="font-bold">{(n.volumeShare * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 border border-black overflow-hidden">
                  <div className="h-full" style={{ width: `${Math.max(2, n.volumeShare * 100)}%`, background: n.color }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <div className="font-chalk text-base leading-none mb-1">Community mood</div>
            {bullish != null ? (
              <>
                <div className="flex h-4 rounded-full overflow-hidden border-2 border-black">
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


      {/* Narrative feed */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8" id="feed">
          <CardTitle sub="Live crypto headlines, tagged with the coins and narratives they mention and the way they lean">Narrative feed</CardTitle>
          <NewsFeed news={d.news} coins={coins.map((c) => ({ id: c.id, symbol: c.symbol, image: c.image }))} />
        </Card>
        <Card className="xl:col-span-4">
          <CardTitle sub="Latest posts from accounts that move meme narratives, straight from X">Voices on X</CardTitle>
          <XVoices />
        </Card>
      </div>

      {/* Leaderboards per pillar */}
      <div id="leaderboards" className="grid gap-6 lg:grid-cols-3 pt-3">
        {(
          [
            ["attention", "Top attention", "Trending searches, sentiment votes, watchlists"],
            ["liquidity", "Top liquidity", d.hasKey ? "Pool liquidity, DEX volume, turnover, buys vs sells" : "Volume and turnover"],
            ["narrative", "Top narrative", "Category momentum, market mood, xStocks"],
          ] as const
        ).map(([k, title, sub], idx) => (
          <Card key={k} badge={idx + 1} fill={PILLAR_COLORS[k]}>
            <CardTitle sub={sub}>{title}</CardTitle>
            <ol className="flex flex-col gap-1.5">
              {byPillar(k).map((c, i) => {
                const s = Math.round(c.pillars.find((p) => p.key === k)?.score ?? 0);
                return (
                  <li key={c.id} className="flex items-center gap-2 text-sm">
                    <span className="w-5 text-right font-bold opacity-60">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <CoinLink coin={c} size={22} showName />
                    </div>
                    <div className="w-20 h-2.5 rounded-full bg-black/10 border border-black overflow-hidden hidden sm:block">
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
      <div className="grid gap-6 xl:grid-cols-12">
        <Card id="coins" className="xl:col-span-9">
          <CardTitle sub="Filter by narrative, by what is driving the move, or by a TradFi link. Click a coin to see why it trended.">Solana meme board</CardTitle>
          <CoinBoard coins={coins} />
        </Card>
        <div className="xl:col-span-3 flex flex-col gap-6">
          <Card id="alerts">
            <CardTitle sub="Signals firing on the latest refresh">Live alerts</CardTitle>
            <div className="flex flex-col gap-3">
              {d.alerts.length === 0 && <p className="text-sm opacity-70">Quiet board. Nothing is firing right now.</p>}
              {d.alerts.map((a, i) => {
                const st = ALERT_STYLE[a.kind];
                const coin = a.coinId ? coins.find((c) => c.id === a.coinId) : undefined;
                const inner = (
                  <div className="rounded-xl border-2 border-black p-3 text-black shadow-[4px_4px_0_0_#000]" style={{ background: st.bg }}>
                    <div className="flex items-center gap-2 font-bold text-sm">
                      {coin ? <TokenImg src={coin.image} symbol={coin.symbol} size={20} /> : <span>{st.icon}</span>}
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
          <Card fill="#cfe8ff">
            <CardTitle sub="Tokenized stocks on Solana, the TradFi signal in the Narrative pillar">Stonks check</CardTitle>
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
          <Card fill="#e6dcff">
            <div className="text-xs font-bold uppercase tracking-widest">Top of the board</div>
            <div className="flex items-center gap-3 mt-2">
              <TokenImg src={top.image} symbol={top.symbol} size={44} href={`/coin/${top.id}`} />
              <div>
                <div className="font-black text-2xl">{top.symbol}</div>
                <div className="text-sm">Meter {top.meter}</div>
              </div>
            </div>
            <p className="text-sm mt-2">{top.why}</p>
            <Link href={`/coin/${top.id}`} className="inline-block mt-3 pill bg-[#9945ff]! text-white! shadow-[3px_3px_0_#000]">
              Open {top.symbol} →
            </Link>
          </Card>
        </div>
      </div>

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


import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { getDashboardCached } from "@/lib/cached";
import { relatedCoins } from "@/lib/data";
import { usd } from "@/lib/format";
import { ChalkBar, ChalkLines, ChalkRing } from "@/components/Chalk";
import { LiveChange, LivePrice } from "@/components/Live";
import { Attribution, Card, CardTitle, NarrativeChips, PILLAR_COLORS, PILLAR_STROKES, TokenImg } from "@/components/ui";

export const revalidate = 300;

const WEIGHTS = { attention: 35, liquidity: 40, narrative: 25 };
const SHELF = ["#b388ff", "#14f195", "#ff5c8a", "#ffd166", "#4cc9f0", "#ff9f45"];

export default async function CoinPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getDashboardCached();
  const coin = d.coins.find((c) => c.id === id);
  if (!coin) notFound();
  const rank = d.coins.indexOf(coin) + 1;
  const related = relatedCoins(coin, d.coins);
  const spark = coin.sparkline;
  const step = Math.max(1, Math.floor(spark.length / 60));
  const priceSeries = spark.filter((_, i) => i % step === 0);

  return (
    <div className="flex flex-col gap-8 max-w-[1300px] mx-auto">
      <Link href="/" className="text-sm opacity-70 hover:opacity-100 inline-flex items-center gap-1.5">
        <ArrowLeft className="w-4 h-4" /> Back to the board
      </Link>

      {/* Header + meter */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 pt-3">
        <Card className="lg:col-span-4 flex flex-col items-center text-center" badge={rank}>
          <TokenImg src={coin.image} symbol={coin.symbol} size={72} />
          <h1 className="font-chalk text-3xl mt-2 leading-tight">{coin.name}</h1>
          <div className="opacity-70">{coin.symbol}</div>
          <div className="my-4">
            <ChalkRing value={coin.meter} size={150} color={PILLAR_STROKES[coin.driver]} label="Meter score" />
          </div>
          <div className="font-chalk text-lg">Meter score</div>
          <div className="text-sm opacity-70 capitalize">Driven by {coin.driver}</div>
          <div className="mt-3">
            <NarrativeChips coin={coin} />
          </div>
          <a
            href={`https://www.coingecko.com/en/coins/${coin.id}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#8dc63f]/60 px-3 py-1.5 text-sm font-semibold text-[#8dc63f] hover:bg-[#8dc63f]/10 transition"
          >
            View on CoinGecko <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </Card>

        <Card className="lg:col-span-8">
          <div className="flex flex-wrap items-baseline gap-3">
            <LivePrice id={coin.id} initial={coin.price} className="text-4xl md:text-5xl font-semibold" />
            <LiveChange id={coin.id} initial={coin.change24h} />
            <span className="flex items-center gap-1.5 text-xs mono text-[#14f195]"><span className="live-dot" />LIVE</span>
            <a href={`https://www.coingecko.com/en/coins/${coin.id}`} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs text-white/60 hover:text-[#8dc63f]">
              CoinGecko <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-sm opacity-70">1h {coin.change1h?.toFixed(1) ?? "–"}% · 7d {coin.change7d?.toFixed(1) ?? "–"}%</span>
          </div>
          <div className="text-sm opacity-70 mt-1">
            Market cap {usd(coin.marketCap)} · Volume 24h {usd(coin.volume24h)}
            {coin.onchain?.liquidityUsd != null && <> · Pool liquidity {usd(coin.onchain.liquidityUsd)}</>}
          </div>
          {priceSeries.length > 2 && (
            <div className="mt-4">
              <ChalkLines series={[{ values: priceSeries, color: (coin.change7d ?? 0) >= 0 ? "#14f195" : "#ff8fab", label: "Price" }]} height={200} labels={["7d ago", "", "", "now"]} />
            </div>
          )}
          {coin.mint && (
            <div className="text-xs opacity-60 mt-2 break-all">
              Solana mint:{" "}
              <a className="underline" href={`https://solscan.io/token/${coin.mint}`} target="_blank" rel="noreferrer">
                {coin.mint}
              </a>
            </div>
          )}
        </Card>
      </div>

      {/* Why it trended */}
      <Card fill="#ffd166" className="p-6 md:p-8">
        <div className="eyebrow">Why it trended</div>
        <p className="font-bold text-2xl md:text-3xl leading-tight sol-text mt-3">{coin.why}</p>
        <p className="text-xs mt-4 opacity-70">Built only from the live numbers below. Not financial advice.</p>
      </Card>

      {/* On-the-spot research */}
      {coin.research && (
        <Card fill={coin.research.tone === "good" ? "#14f195" : coin.research.tone === "risk" ? "#ff5c8a" : "#ffd166"}>
          <div className="eyebrow">On-the-spot research</div>
          <p className="font-chalk text-xl mt-2">{coin.research.verdict}</p>
          <dl className="mt-3 grid gap-3 md:grid-cols-2">
            {coin.research.points.map((pt) => (
              <div key={pt.label} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <dt className="text-[11px] uppercase tracking-wider text-white/50">{pt.label}</dt>
                <dd className="text-sm text-white/85 mt-1">{pt.text}</dd>
              </div>
            ))}
          </dl>
          {coin.research.risks.length > 0 && (
            <div className="mt-3">
              <div className="text-[11px] uppercase tracking-wider text-[#ff5c8a]">Risks</div>
              <ul className="mt-1 list-disc pl-5 text-sm text-white/80">{coin.research.risks.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-3 text-xs">
            <a className="text-[#14f195] hover:underline" target="_blank" rel="noreferrer" href={`https://x.com/search?q=${encodeURIComponent("$" + coin.symbol)}&f=live`}>Who is posting ${coin.symbol} on X</a>
            <a className="text-[#14f195] hover:underline" target="_blank" rel="noreferrer" href={`https://www.coingecko.com/en/coins/${coin.id}`}>CoinGecko page</a>
          </div>
          <p className="text-[11px] mt-3 opacity-60">Written on the spot from live CoinGecko market, onchain and news data each refresh. Not financial advice.</p>
        </Card>
      )}

      {/* Pillars */}
      <div className="grid gap-6 md:grid-cols-3 pt-3">
        {coin.pillars.map((p, i) => (
          <Card key={p.key} fill={PILLAR_COLORS[p.key]} badge={i + 1}>
            <div className="flex items-start justify-between">
              <CardTitle sub={`${WEIGHTS[p.key]}% of the meter`}>{p.label}</CardTitle>
              <span className="text-4xl font-black">{Math.round(p.score)}</span>
            </div>
            <ul className="flex flex-col gap-3">
              {p.signals.map((s) => (
                <li key={s.label} className="text-sm">
                  <div className="flex justify-between gap-2">
                    <span>{s.label}</span>
                    <span className="font-bold text-right">{s.value}</span>
                  </div>
                  <div className="bg-black/80 rounded-md px-1 mt-1">
                    <ChalkBar value={s.score} color={PILLAR_STROKES[p.key]} width={240} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      {/* Related coins shelf */}
      <Card>
        <div className="flex items-baseline justify-between">
          <CardTitle sub="Same narrative, trending in the same window, or a similar pillar profile. A pattern match, not advice.">Related coins</CardTitle>
          <Link href="/#coins" className="text-sm underline">
            Show all
          </Link>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-3">
          {related.map((r, i) => (
            <Link key={r.id} href={`/coin/${r.id}`} className="shrink-0 w-40">
              <div className="rounded-2xl border border-white/10 aspect-square grid place-items-center" style={{ background: `${SHELF[i % SHELF.length]}14`, borderColor: `${SHELF[i % SHELF.length]}55` }}>
                <TokenImg src={r.image} symbol={r.symbol} size={72} />
              </div>
              <div className="mt-2 font-bold">{r.symbol}</div>
              <div className="text-xs opacity-70 flex justify-between">
                <span>Meter {r.meter}</span>
                <span>{r.meter < coin.meter ? "lower, may follow" : "ahead"}</span>
              </div>
            </Link>
          ))}
        </div>
      </Card>

      <div className="text-right">
        <Attribution />
      </div>
    </div>
  );
}

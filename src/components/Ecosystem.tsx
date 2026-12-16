/* Sol Ecosystem tab: sector of the day across Solana beyond memes, and the leading coins in each sector. */
import { Crown, Globe, Newspaper, Orbit } from "lucide-react";
import type { Ecosystem } from "@/lib/ecosystem";
import { pct, usd } from "@/lib/format";
import { Card, CardTitle, Change, TokenImg } from "@/components/ui";

const ROLE_COLOR: Record<string, string> = {
  Momentum: "#14f195",
  Inflow: "#4cc9f0",
  "Hype risk": "#ff5c8a",
  Heavyweight: "#ffd166",
  Steady: "#9aa0c3",
};

export default function EcosystemView({ eco }: { eco: Ecosystem }) {
  const L = eco.leader;
  if (!L) {
    return (
      <Card fill="#ffd166">
        <CardTitle icon={Globe}>Sol Ecosystem</CardTitle>
        <p className="text-sm text-white/70">CoinGecko did not return sector data just now, most likely a rate limit. It refreshes every 30 minutes.</p>
      </Card>
    );
  }
  const maxShare = Math.max(...eco.sectors.map((s) => s.volumeShare), 0.01);
  return (
    <>
      <Card fill={L.color} className="nod-card">
        <div className="eyebrow flex items-center gap-1.5"><Orbit className="w-3.5 h-3.5" /> Solana sector of the day</div>
        <h2 className="font-chalk text-3xl md:text-4xl leading-tight mt-2" style={{ color: L.color }}>{L.label}</h2>
        <p className="mt-2 text-sm text-white/80 max-w-3xl">{eco.why}</p>
        <p className="mt-2 text-sm text-white/80 max-w-3xl"><b>Conclusion:</b> {L.conclusion}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: "24h move", value: pct(L.change24h), note: "market-cap weighted" },
            { label: "7d move", value: pct(L.change7d), note: "market-cap weighted" },
            { label: "Volume share", value: `${(L.volumeShare * 100).toFixed(0)}%`, note: `${usd(L.volume24h)} in 24h` },
            { label: "In the news", value: String(L.newsCount), note: "stories today" },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] uppercase tracking-wider text-white/50">{m.label}</div>
              <div className="mono text-xl mt-1">{m.value}</div>
              <div className="text-[11px] text-white/50">{m.note}</div>
            </div>
          ))}
        </div>
        {L.articles.length > 0 && (
          <ul className="mt-4 flex flex-col gap-1 text-sm">
            {L.articles.map((a) => (
              <li key={a.url} className="flex gap-2"><Newspaper className="w-4 h-4 shrink-0 mt-0.5 text-white/50" /><a href={a.url} target="_blank" rel="noreferrer" className="hover:underline">{a.title}</a><span className="text-white/40 text-xs mt-0.5">{a.source}</span></li>
            ))}
          </ul>
        )}
      </Card>

      <Card fill="#9945ff">
        <CardTitle icon={Globe} sub={`Ranked by the same 40/40/20 blend as the meme narrative of the day: 24h move, share of volume, news flow. ${eco.coinsTracked} Solana coins tracked, stablecoins and treasury tokens left out.`}>
          Sectors on Solana today
        </CardTitle>
        <div className="flex flex-col divide-y divide-white/10">
          {eco.sectors.map((s, i) => (
            <div key={s.key} className="grid grid-cols-12 items-center gap-2 py-2 text-sm">
              <div className="col-span-1 mono text-white/50">#{i + 1}</div>
              <div className="col-span-4 sm:col-span-3 font-semibold flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} />{s.label}</div>
              <div className="col-span-3 sm:col-span-2 text-right"><Change v={s.change24h} /></div>
              <div className="hidden sm:block sm:col-span-2 text-right"><Change v={s.change7d} /></div>
              <div className="col-span-4 sm:col-span-3">
                <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(s.volumeShare / maxShare) * 100}%`, background: s.color }} /></div>
                <div className="text-[11px] text-white/50 mt-0.5">{usd(s.volume24h)} vol · {s.coinCount} coins</div>
              </div>
              <div className="hidden sm:block sm:col-span-1 text-right mono text-white/60">{s.newsCount}</div>
            </div>
          ))}
        </div>
        <div className="mt-1 hidden sm:grid grid-cols-12 gap-2 text-[11px] uppercase tracking-wider text-white/40">
          <div className="col-span-4" /><div className="col-span-2 text-right">24h</div><div className="col-span-2 text-right">7d</div><div className="col-span-3">volume share</div><div className="col-span-1 text-right">news</div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {eco.sectors.map((s) => (
          <Card key={s.key} fill={s.color}>
            <div className="flex items-center justify-between">
              <h3 className="font-chalk text-lg" style={{ color: s.color }}>{s.label}</h3>
              <span className="text-xs mono"><Change v={s.change24h} /></span>
            </div>
            <p className="text-xs text-white/70 mt-1 mb-3">{s.conclusion}</p>
            <ol className="flex flex-col gap-2">
              {s.leaders.map((c, i) => (
                <li key={c.id} className="flex items-center gap-2 text-sm">
                  {i === 0 ? <Crown className="w-3.5 h-3.5 text-[#ffd166]" /> : <span className="w-3.5 text-center text-white/40 mono text-xs">{i + 1}</span>}
                  <TokenImg src={c.image} symbol={c.symbol} size={22} href={`https://www.coingecko.com/en/coins/${c.id}`} />
                  <span className="font-semibold">{c.symbol}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded border whitespace-nowrap" style={{ borderColor: ROLE_COLOR[c.role], color: ROLE_COLOR[c.role] }}>{c.role}</span>
                  <span className="ml-auto mono text-xs text-white/60">{usd(c.marketCap)}</span>
                  <span className="mono text-xs w-14 text-right"><Change v={c.change24h} /></span>
                  <span className="mono font-semibold w-7 text-right">{c.score}</span>
                </li>
              ))}
            </ol>
          </Card>
        ))}
      </div>
      <p className="text-xs text-white/50">
        Roles: Momentum = moving up with volume behind it. Inflow = volume rising ahead of price. Hype risk = price ahead of volume. Heavyweight = largest by market cap. Leader score (0–100): 40% liquidity (24h volume and turnover), 35% momentum (24h and 7d move), 25% size (market cap), ranked against every tracked Solana sector coin. Sector membership comes from CoinGecko categories, limited to coins in CoinGecko&apos;s Solana Ecosystem list. Data: CoinGecko, refreshed every 30 minutes. Not financial advice.
      </p>
    </>
  );
}

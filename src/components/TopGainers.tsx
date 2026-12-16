/* Top gainers: the board's coins ranked purely by 24h price rise. No scoring, just the move. */
import { Rocket } from "lucide-react";
import type { Coin } from "@/lib/types";
import { usd } from "@/lib/format";
import { Card, TokenImg } from "@/components/ui";
import { LiveChange, LivePrice } from "@/components/Live";

export default function TopGainers({ coins }: { coins: Coin[] }) {
  const gainers = [...coins].filter((c) => c.change24h != null && c.change24h > 0).sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0)).slice(0, 6);
  if (!gainers.length) return null;
  return (
    <Card fill="#14f195" id="gainers" data-only="markets">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
        <div>
          <div className="eyebrow flex items-center gap-1.5"><Rocket className="w-3.5 h-3.5" /> Top gainers, 24h</div>
          <div className="font-chalk text-lg">The biggest price moves on Solana memes today</div>
        </div>
        <span className="text-[11px] text-white/50">Ranked by 24h price change only. The meter shows if the move has backing.</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {gainers.map((c, i) => (
          <a key={c.id} href={`/coin/${c.id}`} className="rounded-xl border border-white/10 bg-white/5 p-3 hover:bg-white/10 transition flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="mono text-xs text-white/40">#{i + 1}</span>
              <TokenImg src={c.image} symbol={c.symbol} size={24} />
              <b className="truncate">{c.symbol}</b>
            </div>
            <div className="text-lg"><LiveChange id={c.id} initial={c.change24h} /></div>
            <div className="mono text-xs text-white/70"><LivePrice id={c.id} initial={c.price} /></div>
            <div className="flex items-center justify-between text-[11px] text-white/50">
              <span className="whitespace-nowrap">{usd(c.volume24h)} vol</span>
              <span title="Meter score" className={"whitespace-nowrap " + (c.meter >= 50 ? "text-[#14f195]" : c.meter < 35 ? "text-[#ff5c8a]" : "")}>meter {c.meter}</span>
            </div>
          </a>
        ))}
      </div>
    </Card>
  );
}

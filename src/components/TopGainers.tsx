"use client";

/* Top gainers across the whole Solana market (not only the board), ranked purely by 24h price rise. */
import { useState } from "react";
import { Rocket } from "lucide-react";
import type { Gainers } from "@/lib/gainers";
import { usd } from "@/lib/format";
import { Card, TokenImg } from "@/components/ui";

export default function TopGainers({ data, board }: { data: Gainers; board: Record<string, number> }) {
  const [scope, setScope] = useState<"memes" | "solana">("memes");
  const list = (scope === "memes" ? data.memes : data.solana).slice(0, 12);
  const scanned = scope === "memes" ? data.scanned.memes : data.scanned.solana;
  return (
    <Card fill="#14f195" id="gainers" data-only="markets">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <div className="eyebrow flex items-center gap-1.5"><Rocket className="w-3.5 h-3.5" /> Top gainers, 24h</div>
          <div className="font-chalk text-lg">{scope === "memes" ? "Biggest moves across all Solana memes" : "Biggest moves across all of Solana"}</div>
          <div className="text-[11px] text-white/50 mt-0.5">
            Top {scanned} by volume on CoinGecko, min {usd(data.minVolume, 0)} volume and {usd(data.minMcap, 0)} market cap. Ranked by 24h price change only.
          </div>
        </div>
        <div className="flex gap-1 rounded-lg border border-white/10 bg-white/5 p-1 text-xs font-semibold">
          {(["memes", "solana"] as const).map((k) => (
            <button key={k} onClick={() => setScope(k)} className={`rounded-md px-2.5 py-1 ${scope === k ? "sol-gradient text-black" : "text-white/70 hover:text-white"}`}>
              {k === "memes" ? "Solana memes" : "All Solana"}
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-white/60">No coin clears the volume and market cap floor with a gain right now, or CoinGecko is rate limiting. It refreshes every 3 minutes.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {list.map((c, i) => {
            const meter = board[c.id];
            return (
              <a
                key={c.id}
                href={meter != null ? `/coin/${c.id}` : `https://www.coingecko.com/en/coins/${c.id}`}
                target={meter != null ? undefined : "_blank"}
                rel="noreferrer"
                className="rounded-xl border border-white/10 bg-white/5 p-3 hover:bg-white/10 transition flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="mono text-xs text-white/40">#{i + 1}</span>
                  <TokenImg src={c.image} symbol={c.symbol} size={24} />
                  <b className="truncate">{c.symbol}</b>
                </div>
                <div className="mono text-lg text-[color:var(--up)]">+{c.change24h.toFixed(1)}%</div>
                <div className="mono text-xs text-white/70">{usd(c.price, 3)}</div>
                <div className="flex items-center justify-between gap-1 text-[11px] text-white/50">
                  <span className="whitespace-nowrap">{usd(c.volume24h)} vol</span>
                  <span className="whitespace-nowrap">{usd(c.marketCap)} mc</span>
                </div>
                {meter != null ? (
                  <span className={`text-[11px] whitespace-nowrap ${meter >= 50 ? "text-[#14f195]" : meter < 35 ? "text-[#ff5c8a]" : "text-white/70"}`}>On the board · meter {meter}</span>
                ) : (
                  <span className="text-[11px] text-white/40 whitespace-nowrap">Not on the board yet</span>
                )}
              </a>
            );
          })}
        </div>
      )}
      <p className="mt-3 text-[11px] text-white/40">Big % moves on small caps can reverse fast. Coins on the board carry a meter score that shows whether the move has backing. Not financial advice.</p>
    </Card>
  );
}

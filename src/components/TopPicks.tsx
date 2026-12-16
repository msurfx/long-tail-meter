import type { Coin, Pick } from "@/lib/types";
import { TokenImg } from "./ui";
import { LivePrice, LiveChange } from "./Live";
import { ArrowUpRight, BadgeCheck, Flame, Newspaper, Rocket, Sparkles, Users, Zap } from "lucide-react";

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.4 22H3.3l7.3-8.3L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
    </svg>
  );
}

const CALL = {
  Momentum: { color: "#14f195", Icon: Rocket },
  "Early money": { color: "#00c2ff", Icon: Sparkles },
  "Narrative play": { color: "#b388ff", Icon: Flame },
  Breakout: { color: "#ffd166", Icon: Zap },
} as const;

export default function TopPicks({ picks, coins }: { picks: Pick[]; coins: Coin[] }) {
  const byId = new Map(coins.map((c) => [c.id, c]));
  if (!picks.length) return <p className="text-sm text-white/60">No picks on this refresh.</p>;
  return (
    <div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {picks.map((p, i) => {
        const c = byId.get(p.coinId);
        if (!c) return null;
        const call = CALL[p.call];
        return (
          <div key={p.coinId} className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex flex-col">
            <div className="flex items-center gap-3">
              <span className="mono text-[11px] text-white/40 w-4">{i + 1}</span>
              <TokenImg src={c.image} symbol={c.symbol} size={36} href={`/coin/${c.id}`} />
              <div className="min-w-0 flex-1">
                <a href={`/coin/${c.id}`} className="font-semibold hover:text-[#14f195]">
                  ${c.symbol.toUpperCase()}
                </a>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <LivePrice id={c.id} initial={c.price} />
                  <LiveChange id={c.id} initial={c.change24h} />
                </div>
              </div>
              <div className="text-right">
                <div className="mono text-lg leading-none" style={{ color: call.color }}>{p.conviction}</div>
                <div className="text-[9px] uppercase tracking-wider text-white/40">meter</div>
              </div>
            </div>

            <span
              className="self-start mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold"
              style={{ color: call.color, border: `1px solid ${call.color}88` }}
            >
              <call.Icon className="w-3 h-3" /> {p.call}
            </span>
            <p className="text-[13px] text-white/80 mt-2 line-clamp-4">{p.thesis}</p>

            {p.evidence.length > 0 && (
              <ul className="flex flex-col gap-1 mt-2">
                {p.evidence.map((e) => (
                  <li key={e.label} className="flex items-center gap-1.5 text-[11px] text-white/70">
                    <BadgeCheck className="w-3.5 h-3.5 text-[#14f195] shrink-0" />
                    <span className="truncate">{e.label}</span>
                    <span className="mono ml-auto text-white/90">{e.value}</span>
                  </li>
                ))}
              </ul>
            )}

            {p.headlines.length > 0 && (
              <div className="mt-2 flex flex-col gap-1">
                {p.headlines.slice(0, 2).map((h) => (
                  <a key={h.url} href={h.url} target="_blank" rel="noreferrer" className="flex items-start gap-1.5 text-[11px] text-white/65 hover:text-white">
                    <Newspaper className="w-3.5 h-3.5 mt-px shrink-0 text-white/40" />
                    <span className="line-clamp-1">{h.title}</span>
                    <span className="text-white/35 shrink-0">{h.source}</span>
                  </a>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-1.5 mt-auto pt-3">
              <a href={p.xVoices} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] hover:bg-white/10">
                <Users className="w-3.5 h-3.5" /> Posts from top voices <ArrowUpRight className="w-3 h-3 opacity-60" />
              </a>
              <a href={p.xSearch} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] hover:bg-white/10">
                <XLogo className="w-3 h-3" /> Live ${c.symbol.toUpperCase()} posts <ArrowUpRight className="w-3 h-3 opacity-60" />
              </a>
            </div>
          </div>
        );
      })}
    </div>
      <p className="text-[11px] text-white/45 mt-3">
        Calls come from the meter, not advice. The X buttons open the live posts behind each call: cashtag posts from accounts that move meme narratives, and the full live stream.
      </p>
    </div>
  );
}

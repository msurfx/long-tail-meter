"use client";

import { useMemo, useState } from "react";
import type { NewsSummary } from "@/lib/types";
import { narrativeByKey } from "@/lib/narratives";
import { TokenImg } from "./ui";
import { ArrowUpRight, Clock, Newspaper, TrendingDown, TrendingUp, Minus } from "lucide-react";

type SlimCoin = { id: string; symbol: string; image: string | null };

const LEAN_STYLE = {
  bullish: { bg: "#14f195", label: "Bullish", Icon: TrendingUp },
  bearish: { bg: "#ff5c8a", label: "Bearish", Icon: TrendingDown },
  neutral: { bg: "#8b8fa3", label: "Neutral", Icon: Minus },
} as const;

const SOURCE_TINT: Record<string, string> = {
  Cointelegraph: "#14f195",
  Decrypt: "#9945ff",
  CoinDesk: "#00c2ff",
};

function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

function ArticleImage({ src, source, tint }: { src: string | null; source: string; tint: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-[1.03] transition duration-500" />
    );
  }
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-2"
      style={{ background: `radial-gradient(circle at 30% 20%, ${tint}40, transparent 60%), linear-gradient(135deg, #0b0b14, #151526)` }}
    >
      <Newspaper className="w-8 h-8" style={{ color: tint }} />
      <span className="mono text-[10px] uppercase tracking-[0.2em] text-white/60">{source}</span>
    </div>
  );
}

export default function NewsFeed({ news, coins }: { news: NewsSummary; coins: SlimCoin[] }) {
  const [tab, setTab] = useState<"relevant" | "all" | "bullish" | "bearish">("relevant");
  const coinById = useMemo(() => new Map(coins.map((c) => [c.id, c])), [coins]);
  const items = useMemo(() => {
    const list = news.items.filter((i) =>
      tab === "all" ? true : tab === "relevant" ? i.relevance > 0 : i.lean === tab,
    );
    return (list.length ? list : news.items).slice(0, 12);
  }, [news.items, tab]);

  const total = news.bullish + news.bearish + news.neutral || 1;

  return (
    <div>
      <div className="flex h-3 rounded-full overflow-hidden border border-white/10 mb-1">
        <div style={{ width: `${(news.bullish / total) * 100}%`, background: "#14f195" }} />
        <div style={{ width: `${(news.neutral / total) * 100}%`, background: "#8b8fa3" }} />
        <div style={{ width: `${(news.bearish / total) * 100}%`, background: "#ff8fab" }} />
      </div>
      <div className="flex justify-between text-xs opacity-75 mb-3">
        <span>{news.bullish} bullish</span>
        <span>{news.neutral} neutral</span>
        <span>{news.bearish} bearish</span>
      </div>

      {news.byNarrative.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
          <span className="opacity-70">Narratives in the news:</span>
          {news.byNarrative.map((n) => (
            <span key={n.key} className="pill" style={{ background: n.color }}>
              {n.label} · {n.count} {n.lean > 0.15 ? "up" : n.lean < -0.15 ? "down" : "flat"}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2 mb-3">
        {(["relevant", "all", "bullish", "bearish"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="pill"
            style={{ background: tab === t ? "#9945ff" : "transparent", color: tab === t ? "#fff" : "#f4f1e8", borderColor: tab === t ? "#000" : "#f4f1e855" }}
          >
            {t === "relevant" ? "Memes and Solana" : t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="text-sm opacity-70">No headlines came back from the news feeds on this refresh.</p>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[760px] overflow-y-auto pr-1">
          {items.map((i) => {
            const lean = LEAN_STYLE[i.lean];
            const tint = SOURCE_TINT[i.source] ?? "#9945ff";
            return (
              <article key={i.url} className="group rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden flex flex-col hover:border-white/25 transition">
                <a href={i.url} target="_blank" rel="noreferrer" className="relative block aspect-video overflow-hidden bg-black">
                  <ArticleImage src={i.image} source={i.source} tint={tint} />
                  <span
                    className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold text-black"
                    style={{ background: lean.bg }}
                  >
                    <lean.Icon className="w-3 h-3" /> {lean.label}
                  </span>
                </a>
                <div className="p-3 flex flex-col gap-2 flex-1">
                  <div className="flex items-center gap-2 text-[11px] text-white/55 mono">
                    <span style={{ color: tint }}>{i.source}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{ago(i.publishedAt)}</span>
                  </div>
                  <a href={i.url} target="_blank" rel="noreferrer" className="font-semibold leading-snug text-[15px] hover:text-[#14f195] line-clamp-3">
                    {i.title}
                  </a>
                  {i.summary && <p className="text-xs text-white/60 line-clamp-2">{i.summary}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                    {i.coinIds.map((id) => {
                      const c = coinById.get(id);
                      return c ? <TokenImg key={id} src={c.image} symbol={c.symbol} size={20} href={`/coin/${id}`} /> : null;
                    })}
                    {i.narratives.map((k) => (
                      <span key={k} className="pill text-[10px]" style={{ background: narrativeByKey[k]?.color }}>
                        {narrativeByKey[k]?.label}
                      </span>
                    ))}
                    <a href={i.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-[11px] text-white/60 hover:text-white">
                      Read <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="text-[11px] opacity-60 mt-3">
        Headlines from {news.sources.join(", ") || "public crypto news feeds"}, refreshed every 5 minutes. Lean is a keyword read of the headline, not advice.
      </p>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

export function ArticleImage({ src, source, tint, small = false }: { src: string | null; source: string; tint: string; small?: boolean }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // An image can fail before React hydrates, so check once on mount as well.
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, []);
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img ref={ref} src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-[1.03] transition duration-500" />
    );
  }
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-2"
      style={{ background: `radial-gradient(circle at 30% 20%, ${tint}40, transparent 60%), linear-gradient(135deg, #0b0b14, #151526)` }}
    >
      <Newspaper className={small ? "w-5 h-5" : "w-8 h-8"} style={{ color: tint }} />
      {!small && <span className="mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "rgba(255,255,255,0.6)" }}>{source}</span>}
    </div>
  );
}

function Tags({ item, coinById }: { item: NewsSummary["items"][number]; coinById: Map<string, SlimCoin> }) {
  return (
    <>
      {item.coinIds.map((id) => {
        const c = coinById.get(id);
        return c ? <TokenImg key={id} src={c.image} symbol={c.symbol} size={20} href={`/coin/${id}`} /> : null;
      })}
      {item.narratives.map((k) => {
        const color = narrativeByKey[k]?.color ?? "#9945ff";
        return (
          <span key={k} className="pill text-[10px]" style={{ color, borderColor: `${color}99` }}>
            {narrativeByKey[k]?.label}
          </span>
        );
      })}
    </>
  );
}

function LeanBadge({ lean }: { lean: keyof typeof LEAN_STYLE }) {
  const l = LEAN_STYLE[lean];
  return (
    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold text-black" style={{ background: l.bg }}>
      <l.Icon className="w-3 h-3" /> {l.label}
    </span>
  );
}

/** A crypto front page: one lead story, a grid of articles, and a briefing rail passed in from the server. */
export default function NewsFeed({ news, coins, briefing }: { news: NewsSummary; coins: SlimCoin[]; briefing?: React.ReactNode }) {
  const [tab, setTab] = useState<"all" | "relevant" | "bullish" | "bearish">("all");
  const coinById = useMemo(() => new Map(coins.map((c) => [c.id, c])), [coins]);
  const items = useMemo(() => {
    const list = news.items.filter((i) => (tab === "all" ? true : tab === "relevant" ? i.relevance > 0 : i.lean === tab));
    return (list.length ? list : news.items).slice(0, 7);
  }, [news.items, tab]);
  const lead = items.find((i) => i.image) ?? items[0];
  const rest = items.filter((i) => i !== lead);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="xl:col-span-8 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {(["all", "relevant", "bullish", "bearish"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="pill"
              style={{ color: tab === t ? "#14f195" : "var(--muted)", borderColor: tab === t ? "#14f195" : "var(--line)", background: tab === t ? "#14f19514" : "transparent" }}
            >
              {t === "all" ? "Top stories" : t === "relevant" ? "Memes and Solana" : t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {!lead ? (
          <p className="text-sm opacity-70">No headlines came back from the news feeds on this refresh.</p>
        ) : (
          <>
            <article className="group grid md:grid-cols-5 rounded-xl border border-white/10 bg-white/[0.04] overflow-hidden hover:border-white/25 transition">
              <a href={lead.url} target="_blank" rel="noreferrer" className="relative block md:col-span-3 aspect-video md:aspect-auto md:min-h-[260px] overflow-hidden bg-[#14163a]">
                <ArticleImage src={lead.image} source={lead.source} tint={SOURCE_TINT[lead.source] ?? "#9945ff"} />
                <LeanBadge lean={lead.lean} />
              </a>
              <div className="md:col-span-2 p-5 flex flex-col gap-3">
                <div className="eyebrow">Lead story</div>
                <div className="flex items-center gap-2 text-[11px] text-white/55 mono">
                  <span style={{ color: SOURCE_TINT[lead.source] ?? "#9945ff" }}>{lead.source}</span>
                  <span suppressHydrationWarning className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{ago(lead.publishedAt)}</span>
                </div>
                <a href={lead.url} target="_blank" rel="noreferrer" className="font-chalk text-2xl leading-tight hover:text-[#14f195]">
                  {lead.title}
                </a>
                {lead.summary && <p className="text-sm text-white/65 line-clamp-4">{lead.summary}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-1.5">
                  <Tags item={lead} coinById={coinById} />
                  <a href={lead.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs text-white/70 hover:text-white">
                    Read the story <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </article>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {rest.map((i) => {
                const tint = SOURCE_TINT[i.source] ?? "#9945ff";
                return (
                  <article key={i.url} className="group rounded-xl border border-white/10 bg-white/[0.04] overflow-hidden flex flex-col hover:border-white/25 transition">
                    <a href={i.url} target="_blank" rel="noreferrer" className="relative block aspect-video overflow-hidden bg-[#14163a]">
                      <ArticleImage src={i.image} source={i.source} tint={tint} />
                      <LeanBadge lean={i.lean} />
                    </a>
                    <div className="p-3 flex flex-col gap-2 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-white/55 mono">
                        <span style={{ color: tint }}>{i.source}</span>
                        <span suppressHydrationWarning className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{ago(i.publishedAt)}</span>
                      </div>
                      <a href={i.url} target="_blank" rel="noreferrer" className="font-semibold leading-snug text-[15px] hover:text-[#14f195] line-clamp-3">
                        {i.title}
                      </a>
                      {i.summary && <p className="text-xs text-white/60 line-clamp-2">{i.summary}</p>}
                      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                        <Tags item={i} coinById={coinById} />
                        <a href={i.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-[11px] text-white/60 hover:text-white">
                          Read <ArrowUpRight className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
        <p className="text-[11px] opacity-60">
          Headlines from {news.sources.join(", ") || "public crypto news feeds"}, refreshed every 5 minutes. Lean is a keyword read of the headline, not advice.
        </p>
      </div>
      <aside className="xl:col-span-4 flex flex-col gap-4">{briefing}</aside>
    </div>
  );
}

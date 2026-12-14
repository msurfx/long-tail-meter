"use client";

import { useMemo, useState } from "react";
import type { NewsSummary } from "@/lib/types";
import { narrativeByKey } from "@/lib/narratives";
import { TokenImg } from "./ui";

type SlimCoin = { id: string; symbol: string; image: string | null };

const LEAN_STYLE = {
  bullish: { bg: "#14f195", label: "Bullish" },
  bearish: { bg: "#ff5c8a", label: "Bearish" },
  neutral: { bg: "#8b8fa3", label: "Neutral" },
} as const;

function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

export default function NewsFeed({ news, coins }: { news: NewsSummary; coins: SlimCoin[] }) {
  const [tab, setTab] = useState<"relevant" | "all" | "bullish" | "bearish">("relevant");
  const coinById = useMemo(() => new Map(coins.map((c) => [c.id, c])), [coins]);
  const items = useMemo(() => {
    const list = news.items.filter((i) =>
      tab === "all" ? true : tab === "relevant" ? i.relevance > 0 : i.lean === tab,
    );
    return (list.length ? list : news.items).slice(0, 14);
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
              {n.label} · {n.count} {n.lean > 0.15 ? "▲" : n.lean < -0.15 ? "▼" : "•"}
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
        <ul className="flex flex-col gap-2 max-h-[560px] overflow-y-auto pr-1">
          {items.map((i) => (
            <li key={i.url} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 hover:bg-white/[0.06] transition">
              <div className="flex items-center gap-2 text-[11px] opacity-75 mb-1">
                <span className="pill" style={{ background: LEAN_STYLE[i.lean].bg }}>
                  {LEAN_STYLE[i.lean].label}
                </span>
                <span>{i.source}</span>
                <span>·</span>
                <span>{ago(i.publishedAt)}</span>
              </div>
              <a href={i.url} target="_blank" rel="noreferrer" className="font-semibold leading-snug hover:underline">
                {i.title}
              </a>
              {(i.coinIds.length > 0 || i.narratives.length > 0) && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {i.coinIds.map((id) => {
                    const c = coinById.get(id);
                    return c ? <TokenImg key={id} src={c.image} symbol={c.symbol} size={20} href={`/coin/${id}`} /> : null;
                  })}
                  {i.narratives.map((k) => (
                    <span key={k} className="pill text-[10px]" style={{ background: narrativeByKey[k]?.color }}>
                      {narrativeByKey[k]?.label}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11px] opacity-60 mt-3">
        Headlines from {news.sources.join(", ") || "public crypto news feeds"}, refreshed every 5 minutes. Lean is a keyword read of the headline, not advice.
      </p>
    </div>
  );
}

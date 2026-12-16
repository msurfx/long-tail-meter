"use client";

import Link from "next/link";
import { useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, Flame } from "lucide-react";
import { moveOver, useLiveQuotes } from "@/lib/livePrices";
import { usd } from "@/lib/format";
import { TokenImg } from "./ui";

type Row = { id: string; symbol: string; image: string | null; meter: number; price: number; change24h: number | null; color: string; trending: boolean };

function Move({ v }: { v: { pct: number; span: number } | null }) {
  if (!v) return <span className="text-white/35">…</span>;
  const up = v.pct >= 0;
  return (
    <span className="mono inline-flex items-center gap-0.5" style={{ color: Math.abs(v.pct) < 0.005 ? "var(--muted)" : up ? "var(--up)" : "var(--down)" }}>
      {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
      {Math.abs(v.pct).toFixed(2)}%
    </span>
  );
}

/**
 * The meter leaders with live price action: price, 24h, and the move over the last 1 and 5 minutes,
 * from prices polled every 20 seconds. Sort by meter or by the 5 minute move to see what is running now.
 */
export default function LiveMovers({ rows }: { rows: Row[] }) {
  const { quotes, lastUpdated } = useLiveQuotes(rows.map((r) => r.id));
  const [sort, setSort] = useState<"meter" | "move">("meter");
  const data = rows.map((r) => {
    const q = quotes[r.id];
    return { ...r, price: q?.price ?? r.price, change24h: q?.change24h ?? r.change24h, m1: moveOver(r.id, 1), m5: moveOver(r.id, 5) };
  });
  const sorted = sort === "meter" ? data : [...data].sort((a, b) => (b.m5?.pct ?? -1e9) - (a.m5?.pct ?? -1e9));
  const span = Math.max(0, ...data.map((d) => d.m5?.span ?? 0));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
        {(["meter", "move"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setSort(k)}
            className="pill"
            style={{ color: sort === k ? "#14f195" : "var(--muted)", borderColor: sort === k ? "#14f195" : "var(--line)", background: sort === k ? "#14f19514" : "transparent" }}
          >
            {k === "meter" ? "By meter" : "Moving now (5m)"}
          </button>
        ))}
        <span className="ml-auto inline-flex items-center gap-1.5 mono text-[11px] text-white/50">
          <span className="live-dot" />
          {lastUpdated ? `tick ${new Date(lastUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "connecting"}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[460px]">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-white/45 text-right">
              <th className="text-left font-medium py-1.5">Coin</th>
              <th className="font-medium">Meter</th>
              <th className="font-medium">Price</th>
              <th className="font-medium">1m</th>
              <th className="font-medium">5m</th>
              <th className="font-medium">24h</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const hot = (r.m5?.pct ?? 0) >= 1 || (r.m1?.pct ?? 0) >= 0.5;
              return (
                <tr key={r.id} className="border-t border-white/5 text-right">
                  <td className="text-left py-1.5">
                    <Link href={`/coin/${r.id}`} className="inline-flex items-center gap-2 font-semibold hover:text-[#14f195]">
                      <TokenImg src={r.image} symbol={r.symbol} size={20} />
                      {r.symbol}
                      {r.trending && <Activity className="w-3 h-3 text-[#ffd166]" aria-label="Trending on CoinGecko" />}
                      {hot && <Flame className="w-3 h-3 text-[#ff9f45]" aria-label="Moving fast" />}
                    </Link>
                  </td>
                  <td className="mono font-semibold" style={{ color: r.color }}>{r.meter}</td>
                  <td className="mono">{usd(r.price, 4)}</td>
                  <td><Move v={r.m1} /></td>
                  <td><Move v={r.m5} /></td>
                  <td className="mono" style={{ color: (r.change24h ?? 0) >= 0 ? "var(--up)" : "var(--down)" }}>
                    {r.change24h == null ? "–" : `${r.change24h >= 0 ? "+" : ""}${r.change24h.toFixed(1)}%`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-white/45 mt-2">
        Prices refresh every 20 seconds from CoinGecko. 1m and 5m moves build up while the page is open{span > 0 && span < 5 ? ` (${span} min of history so far)` : ""}.{" "}
        <Activity className="inline w-3 h-3 text-[#ffd166]" /> trending on CoinGecko · <Flame className="inline w-3 h-3 text-[#ff9f45]" /> moving fast
      </p>
    </div>
  );
}

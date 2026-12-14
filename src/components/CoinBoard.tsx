"use client";

import { useMemo, useState } from "react";
import type { Coin } from "@/lib/types";
import { NARRATIVES, narrativeByKey } from "@/lib/narratives";
import { usd } from "@/lib/format";
import { ChalkSpark } from "./Chalk";
import { Change, CoinLink, NarrativeChips, PILLAR_STROKES } from "./ui";

type Filter =
  | { type: "all" }
  | { type: "narrative"; key: string }
  | { type: "driver"; key: Coin["driver"] }
  | { type: "tradfi" }
  | { type: "fresh" };

const DRIVER_LABEL: Record<Coin["driver"], string> = {
  attention: "Attention-led",
  liquidity: "Money-led",
  narrative: "Narrative-led",
};

function matches(c: Coin, f: Filter) {
  switch (f.type) {
    case "all":
      return true;
    case "narrative":
      return c.narratives.includes(f.key);
    case "driver":
      return c.driver === f.key;
    case "tradfi":
      return c.narratives.some((k) => narrativeByKey[k].tradfi);
    case "fresh": {
      const created = c.onchain?.poolCreatedAt ? Date.parse(c.onchain.poolCreatedAt) : NaN;
      return isFinite(created) && Date.now() - created < 30 * 864e5;
    }
  }
}

export default function CoinBoard({ coins }: { coins: Coin[] }) {
  const [filter, setFilter] = useState<Filter>({ type: "all" });
  const [view, setView] = useState<"grid" | "list">("list");
  const shown = useMemo(() => coins.filter((c) => matches(c, filter)), [coins, filter]);

  const chips: { label: string; f: Filter; color: string }[] = [
    { label: "All", f: { type: "all" }, color: "#f4f1e8" },
    ...NARRATIVES.filter((n) => coins.some((c) => c.narratives.includes(n.key))).map((n) => ({
      label: n.label,
      f: { type: "narrative", key: n.key } as Filter,
      color: n.color,
    })),
    ...(["attention", "liquidity", "narrative"] as const).map((k) => ({ label: DRIVER_LABEL[k], f: { type: "driver", key: k } as Filter, color: "#fff1b8" })),
    { label: "TradFi-linked", f: { type: "tradfi" }, color: "#cfe8ff" },
    ...(coins.some((c) => c.onchain?.poolCreatedAt) ? [{ label: "Fresh pools (<30d)", f: { type: "fresh" } as Filter, color: "#e8ffc2" }] : []),
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {chips.map((ch) => {
          const active = JSON.stringify(ch.f) === JSON.stringify(filter);
          return (
            <button
              key={ch.label}
              onClick={() => setFilter(ch.f)}
              className="pill transition"
              style={{ background: active ? ch.color : "transparent", color: active ? "#111" : "#f4f1e8", borderColor: active ? "#000" : "#f4f1e855", boxShadow: active ? "3px 3px 0 #000" : "none" }}
            >
              {ch.label}
            </button>
          );
        })}
        <div className="ml-auto flex rounded-xl border-2 border-black overflow-hidden">
          {(["grid", "list"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className="px-3 py-1 text-sm font-bold"
              style={{ background: view === v ? "#9945ff" : "#f4f1e8", color: view === v ? "#fff" : "#111" }}
            >
              {v === "grid" ? "▦ Grid" : "☰ List"}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 && <p className="opacity-70 py-6 text-center">No coins match this filter right now.</p>}

      {view === "list" ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide opacity-60">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Coin</th>
                <th className="py-2 pr-2">Narrative</th>
                <th className="py-2 pr-2">Meter</th>
                <th className="py-2 pr-2 hidden md:table-cell">Driver</th>
                <th className="py-2 pr-2 text-right">Price</th>
                <th className="py-2 pr-2 text-right">24h</th>
                <th className="py-2 pr-2 text-right hidden md:table-cell">Volume</th>
                <th className="py-2 hidden 2xl:table-cell">7d</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c, i) => (
                <tr key={c.id} className="border-t border-white/10">
                  <td className="py-2 pr-2 opacity-60">{i + 1}</td>
                  <td className="py-2 pr-2">
                    <CoinLink coin={c} showName />
                  </td>
                  <td className="py-2 pr-2">
                    <NarrativeChips coin={c} />
                  </td>
                  <td className="py-2 pr-2 w-36">
                    <div className="flex items-center gap-2">
                      <span className="font-bold w-7">{c.meter}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-white/10 border border-black overflow-hidden">
                        <div className="h-full" style={{ width: `${c.meter}%`, background: PILLAR_STROKES[c.driver] }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-2 pr-2 hidden md:table-cell opacity-80 whitespace-nowrap">{DRIVER_LABEL[c.driver]}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{usd(c.price, 4)}</td>
                  <td className="py-2 pr-2 text-right">
                    <Change v={c.change24h} />
                  </td>
                  <td className="py-2 pr-2 text-right tabular-nums hidden md:table-cell">{usd(c.volume24h)}</td>
                  <td className="py-2 hidden 2xl:table-cell">
                    <ChalkSpark values={c.sparkline} width={90} height={28} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 pt-3">
          {shown.map((c, i) => (
            <div key={c.id} className="card card-light p-4" style={{ background: i % 4 === 0 ? "#e6dcff" : i % 4 === 1 ? "#c9f7df" : i % 4 === 2 ? "#fff1b8" : "#ffd6e7" }}>
              <span className="badge">{i + 1}</span>
              <div className="flex items-start justify-between gap-2">
                <CoinLink coin={c} size={36} />
                <span className="text-3xl font-black">{c.meter}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-lg font-bold">{usd(c.price, 4)}</span>
                <Change v={c.change24h} />
              </div>
              <div className="mt-2 text-xs opacity-80">{DRIVER_LABEL[c.driver]}</div>
              <div className="mt-2">
                <NarrativeChips coin={c} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

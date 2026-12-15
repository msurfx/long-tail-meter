"use client";

import ThemeToggle from "./ThemeToggle";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLiveQuotes } from "@/lib/livePrices";
import { usd } from "@/lib/format";
import { TokenImg } from "./ui";

/** A price that updates live and flashes green or red when it ticks. */
export function LivePrice({ id, initial, digits = 4, className = "" }: { id: string; initial: number; digits?: number; className?: string }) {
  const { quotes } = useLiveQuotes([id]);
  const price = quotes[id]?.price ?? initial;
  const prev = useRef(price);
  const [flash, setFlash] = useState<"" | "flash-up" | "flash-down">("");
  useEffect(() => {
    if (price !== prev.current) {
      setFlash(price > prev.current ? "flash-up" : "flash-down");
      prev.current = price;
      const t = setTimeout(() => setFlash(""), 1200);
      return () => clearTimeout(t);
    }
  }, [price]);
  return <span className={`mono rounded px-1 -mx-1 ${flash} ${className}`}>{usd(price, digits)}</span>;
}

/** 24h change that follows the live feed. */
export function LiveChange({ id, initial }: { id: string; initial: number | null }) {
  const { quotes } = useLiveQuotes([id]);
  const v = quotes[id]?.change24h ?? initial;
  if (v == null) return <span className="opacity-50">–</span>;
  const up = v >= 0;
  return (
    <span className="pill mono" style={{ background: up ? "rgba(20,241,149,.12)" : "rgba(255,92,138,.12)", color: up ? "var(--up)" : "var(--down)", borderColor: up ? "rgba(20,241,149,.35)" : "rgba(255,92,138,.35)" }}>
      {up ? "+" : ""}
      {v.toFixed(1)}%
    </span>
  );
}

type TapeCoin = { id: string; symbol: string; image: string | null; price: number; change24h: number | null };

/** CoinGecko-style ticker tape across the top of every page. */
export function TickerTape() {
  const [coins, setCoins] = useState<TapeCoin[]>([]);
  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setCoins((d.coins as TapeCoin[]).slice(0, 30)))
      .catch(() => {});
  }, []);
  const ids = ["solana", "bitcoin", ...coins.map((c) => c.id)];
  const { quotes, lastUpdated } = useLiveQuotes(ids);
  const items: TapeCoin[] = [
    { id: "solana", symbol: "SOL", image: null, price: 0, change24h: null },
    { id: "bitcoin", symbol: "BTC", image: null, price: 0, change24h: null },
    ...coins,
  ];
  const row = items.map((c) => {
    const q = quotes[c.id];
    const price = q?.price ?? c.price;
    const ch = q?.change24h ?? c.change24h;
    if (!price) return null;
    return (
      <Link key={c.id} href={c.id === "solana" || c.id === "bitcoin" ? "/" : `/coin/${c.id}`} className="flex items-center gap-2 px-4 text-xs whitespace-nowrap hover:bg-white/5">
        {c.image && <TokenImg src={c.image} symbol={c.symbol} size={16} />}
        <span className="font-semibold">{c.symbol}</span>
        <span className="mono text-white/80">{usd(price, 4)}</span>
        {ch != null && <span className={`mono ${ch >= 0 ? "text-[#14f195]" : "text-[#ff5c8a]"}`}>{ch >= 0 ? "+" : "−"}{Math.abs(ch).toFixed(1)}%</span>}
      </Link>
    );
  });
  return (
    <div className="sticky top-0 z-40 flex items-center border-b border-white/5 bg-[#14163a]/80 backdrop-blur h-9 overflow-hidden">
      <div className="flex items-center gap-2 px-3 h-full border-r border-white/10 shrink-0 text-[11px] mono text-[#14f195]">
        <span className="live-dot" /> LIVE
        {lastUpdated > 0 && <span className="text-white/40 hidden md:inline">{new Date(lastUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>}
      </div>
      <div className="overflow-hidden flex-1">
        <div className="ticker-track">
          <div className="flex">{row}</div>
          <div className="flex" aria-hidden>
            {row}
          </div>
        </div>
      </div>
      <div className="flex items-center px-2 h-full border-l border-white/10 shrink-0">
        <ThemeToggle compact />
      </div>
    </div>
  );
}

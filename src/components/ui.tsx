/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Coin } from "@/lib/types";
import { narrativeByKey } from "@/lib/narratives";

export const PILLAR_COLORS = { attention: "#ffd6e7", liquidity: "#c9f7df", narrative: "#e6dcff" } as const;
export const PILLAR_STROKES = { attention: "#ff8fab", liquidity: "#14f195", narrative: "#b27bff" } as const;

/** Token picture, with a chalk initial when the coin has no logo. */
export function TokenImg({ src, symbol, size = 28, href }: { src: string | null | undefined; symbol: string; size?: number; href?: string }) {
  const img = <TokenPic src={src} symbol={symbol} size={size} />;
  if (!href) return img;
  const external = href.startsWith("http");
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" title={symbol} className="shrink-0 hover:scale-110 transition">
      {img}
    </a>
  ) : (
    <Link href={href} title={`Open ${symbol}`} className="shrink-0 hover:scale-110 transition">
      {img}
    </Link>
  );
}

function TokenPic({ src, symbol, size }: { src: string | null | undefined; symbol: string; size: number }) {
  if (src && !src.includes("missing")) {
    return (
      <img
        src={src}
        alt={`${symbol} logo`}
        width={size}
        height={size}
        loading="lazy"
        className="rounded-full border-2 border-black bg-white shrink-0 object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="font-chalk grid place-items-center rounded-full border-2 border-black bg-[var(--color-lilac)] text-black shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.6 }}
    >
      {symbol.slice(0, 1)}
    </span>
  );
}

export function Card({
  children,
  className = "",
  badge,
  fill,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  badge?: number | string;
  fill?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`card ${fill ? "card-light" : ""} p-4 md:p-5 ${className}`} style={fill ? { background: fill } : undefined}>
      {badge != null && <span className="badge">{badge}</span>}
      {children}
    </section>
  );
}

export function CardTitle({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-3">
      <h2 className="font-chalk text-lg leading-tight">{children}</h2>
      {sub && <p className="text-xs opacity-70 mt-1">{sub}</p>}
    </div>
  );
}

export function Change({ v, className = "" }: { v: number | null | undefined; className?: string }) {
  if (v == null || !isFinite(v)) return <span className={`opacity-60 ${className}`}>–</span>;
  const up = v >= 0;
  return (
    <span className={`pill ${className}`} style={{ background: up ? "#c9f7df" : "#ffd6e7" }}>
      {up ? "+" : ""}
      {v.toFixed(1)}%
    </span>
  );
}

export function NarrativeChips({ coin }: { coin: Coin }) {
  if (!coin.narratives.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {coin.narratives.map((k) => (
        <span key={k} className="pill" style={{ background: narrativeByKey[k].color }}>
          {narrativeByKey[k].label}
        </span>
      ))}
    </span>
  );
}

export function CoinLink({ coin, size = 24, showName = false }: { coin: Coin; size?: number; showName?: boolean }) {
  return (
    <Link href={`/coin/${coin.id}`} className="flex items-center gap-2 min-w-0 hover:underline">
      <TokenImg src={coin.image} symbol={coin.symbol} size={size} />
      <span className="font-bold">{coin.symbol}</span>
      {showName && <span className="truncate opacity-70 text-sm">{coin.name}</span>}
    </Link>
  );
}

export function Attribution() {
  return (
    <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="text-xs opacity-70 hover:opacity-100 underline decoration-dotted">
      Data by CoinGecko
    </a>
  );
}

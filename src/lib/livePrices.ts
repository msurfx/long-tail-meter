"use client";

import { useEffect, useSyncExternalStore } from "react";

export type LiveQuote = { price: number; change24h: number | null; volume24h: number | null };

// One shared poller for the whole page: components register the coin ids they show,
// and every 30 seconds the union is refreshed from /api/prices.
const POLL_MS = 30_000;
const wanted = new Map<string, number>();
let quotes: Record<string, LiveQuote> = {};
let lastUpdated = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

async function refresh() {
  if (!wanted.size || (typeof document !== "undefined" && document.hidden)) return;
  try {
    const res = await fetch(`/api/prices?ids=${[...wanted.keys()].join(",")}`);
    if (!res.ok) return;
    const data = (await res.json()) as Record<string, LiveQuote>;
    quotes = { ...quotes, ...data };
    lastUpdated = Date.now();
    listeners.forEach((l) => l());
  } catch {
    /* keep the last quotes */
  }
}

function ensureTimer() {
  if (timer || typeof window === "undefined") return;
  timer = setInterval(refresh, POLL_MS);
  setTimeout(refresh, 1500);
}

export function useLiveQuotes(ids: string[]) {
  const key = ids.join(",");
  useEffect(() => {
    const list = key ? key.split(",") : [];
    list.forEach((id) => wanted.set(id, (wanted.get(id) ?? 0) + 1));
    ensureTimer();
    return () => {
      list.forEach((id) => {
        const n = (wanted.get(id) ?? 1) - 1;
        if (n <= 0) wanted.delete(id);
        else wanted.set(id, n);
      });
    };
  }, [key]);
  const snap = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => quotes,
    () => quotes,
  );
  return { quotes: snap, lastUpdated };
}

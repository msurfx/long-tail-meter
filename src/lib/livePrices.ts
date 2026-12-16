"use client";

import { useEffect, useSyncExternalStore } from "react";

export type LiveQuote = { price: number; change24h: number | null; volume24h: number | null; updatedAt?: number | null };

// One shared poller for the whole page: components register the coin ids they show,
// and every 30 seconds the union is refreshed from /api/prices.
const POLL_MS = 20_000;
const wanted = new Map<string, number>();
let quotes: Record<string, LiveQuote> = {};
let lastUpdated = 0;

// Rolling price history for short-term moves (1 and 5 minutes). Kept for 10 minutes and saved in
// localStorage, so a reload keeps the window instead of starting from zero.
const HIST_MS = 10 * 60_000;
const HIST_KEY = "nm-price-hist-v2";
let history: Record<string, [number, number][]> = {};
if (typeof window !== "undefined") {
  try {
    const raw = JSON.parse(localStorage.getItem(HIST_KEY) ?? "{}") as Record<string, [number, number][]>;
    const cutoff = Date.now() - HIST_MS;
    for (const [id, pts] of Object.entries(raw)) history[id] = pts.filter(([t]) => t > cutoff);
  } catch {
    history = {};
  }
}
function record(data: Record<string, LiveQuote>) {
  const cutoff = Date.now() - HIST_MS;
  for (const [id, q] of Object.entries(data)) {
    if (!q?.price) continue;
    // Time each point by when CoinGecko last updated the price, and skip repeats or older (cached) quotes,
    // so a stale response can never show up as a sudden move.
    const t = q.updatedAt ?? Date.now();
    const pts = (history[id] ?? []).filter(([pt]) => pt > cutoff);
    if (pts.length && t <= pts[pts.length - 1][0]) continue;
    pts.push([t, q.price]);
    history[id] = pts;
  }
  try {
    localStorage.setItem(HIST_KEY, JSON.stringify(history));
  } catch {}
}

/** % change over the last `mins` minutes, from the oldest point at least that old; null until enough history. */
export function moveOver(id: string, mins: number): { pct: number; span: number } | null {
  const pts = history[id];
  if (!pts || pts.length < 2) return null;
  const now = pts[pts.length - 1];
  const target = now[0] - mins * 60_000;
  let base: [number, number] | null = null;
  for (const p of pts) if (p[0] <= target + 5_000) base = p;
  // Not a full window yet: use the oldest point, so the move shows as soon as there is any history.
  const ref = base ?? pts[0];
  if (ref === now || !ref[1]) return null;
  return { pct: ((now[1] - ref[1]) / ref[1]) * 100, span: Math.round((now[0] - ref[0]) / 60_000) };
}
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

async function refresh() {
  if (!wanted.size || (typeof document !== "undefined" && document.hidden)) return;
  try {
    const res = await fetch(`/api/prices?ids=${[...wanted.keys()].join(",")}`);
    if (!res.ok) return;
    const data = (await res.json()) as Record<string, LiveQuote>;
    // Keep the newer quote when a cached response is older than what we already show.
    const fresh: Record<string, LiveQuote> = {};
    for (const [id, q] of Object.entries(data)) {
      const prev = quotes[id];
      if (!prev?.updatedAt || !q.updatedAt || q.updatedAt >= prev.updatedAt) fresh[id] = q;
    }
    quotes = { ...quotes, ...fresh };
    record(data);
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

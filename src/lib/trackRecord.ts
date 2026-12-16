// Track record of the daily top picks. A GitHub Actions job (.github/workflows/track-record.yml)
// saves each day's picks with their prices to track-record.json on the repo's `data` branch.
// Here we read that file and price every call against today, in USD and against SOL.

import { cg } from "./coingecko";

export type Snapshot = {
  date: string; // YYYY-MM-DD (UTC)
  at: string; // ISO time the snapshot was taken
  sol: number | null;
  narrative: string | null;
  picks: { coinId: string; symbol: string; name: string; image: string | null; call: string; conviction: number; price: number }[];
};

export type CallResult = Snapshot["picks"][number] & { date: string; now: number | null; change: number | null; vsSol: number | null; days: number };
export type TrackRecord = { calls: CallResult[]; since: string | null; hitRate: number | null; avg: number | null; avgVsSol: number | null; source: string };

const REPO = process.env.TRACK_RECORD_REPO ?? "msurfx/long-tail-meter";
export const TRACK_RECORD_URL = `https://raw.githubusercontent.com/${REPO}/data/track-record.json`;

export async function getTrackRecord(known: Map<string, number>, solNow: number | null): Promise<TrackRecord> {
  let snaps: Snapshot[] = [];
  try {
    const res = await fetch(TRACK_RECORD_URL, { next: { revalidate: 900 } });
    if (res.ok) snaps = (await res.json()) as Snapshot[];
  } catch {
    /* no record yet */
  }
  snaps = Array.isArray(snaps) ? snaps.filter((s) => s && Array.isArray(s.picks)).sort((a, b) => b.date.localeCompare(a.date)) : [];
  const missing = [...new Set(snaps.flatMap((s) => s.picks.map((p) => p.coinId)))].filter((id) => !known.has(id));
  if (missing.length) {
    const px = await cg<Record<string, { usd?: number }>>(`/simple/price?ids=${missing.slice(0, 50).join(",")}&vs_currencies=usd`, 300);
    for (const [id, v] of Object.entries(px ?? {})) if (v?.usd) known.set(id, v.usd);
  }
  const nowMs = Date.now();
  const calls: CallResult[] = snaps.flatMap((s) =>
    s.picks.map((p) => {
      const now = known.get(p.coinId) ?? null;
      const change = now != null && p.price ? (now / p.price - 1) * 100 : null;
      const solMove = solNow != null && s.sol ? (solNow / s.sol - 1) * 100 : null;
      return { ...p, date: s.date, now, change, vsSol: change != null && solMove != null ? change - solMove : null, days: Math.max(0, Math.floor((nowMs - Date.parse(s.at)) / 86_400_000)) };
    }),
  );
  const scored = calls.filter((c) => c.change != null && c.days >= 1);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  return {
    calls,
    since: snaps.length ? snaps[snaps.length - 1].date : null,
    hitRate: scored.length ? scored.filter((c) => (c.change ?? 0) > 0).length / scored.length : null,
    avg: mean(scored.map((c) => c.change as number)),
    avgVsSol: mean(scored.filter((c) => c.vsSol != null).map((c) => c.vsSol as number)),
    source: `https://github.com/${REPO}/blob/data/track-record.json`,
  };
}

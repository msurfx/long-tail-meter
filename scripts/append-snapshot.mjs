// Used by the track-record workflow: fetch today's picks and add them to track-record.json (one entry per day).
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const site = process.env.SITE_URL || "https://memewiredaily.vercel.app";
const file = process.argv[2] || "track-record.json";
const res = await fetch(`${site}/api/snapshot`, { headers: { "cache-control": "no-cache" } });
if (!res.ok) throw new Error(`snapshot ${res.status}`);
const snap = await res.json();
if (!snap.picks?.length) throw new Error("no picks in snapshot");
const list = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
if (list.some((s) => s.date === snap.date)) {
  console.log(`already have ${snap.date}`);
} else {
  list.push(snap);
  writeFileSync(file, JSON.stringify(list, null, 2) + "\n");
  console.log(`added ${snap.date}: ${snap.picks.map((p) => p.symbol).join(", ")}`);
}

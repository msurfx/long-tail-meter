// Thin server-side CoinGecko client. The API key never reaches the browser.
// Supports a free Demo key (api.coingecko.com) or a paid Pro key (pro-api.coingecko.com).
// Without any key, the keyless public API still serves the core endpoints, but
// onchain (Solana pool) endpoints are skipped.

const DEMO_KEY = process.env.COINGECKO_DEMO_API_KEY;
const PRO_KEY = process.env.COINGECKO_PRO_API_KEY;

export const hasKey = Boolean(DEMO_KEY || PRO_KEY);

const BASE = PRO_KEY
  ? "https://pro-api.coingecko.com/api/v3"
  : "https://api.coingecko.com/api/v3";

function headers(): HeadersInit {
  if (PRO_KEY) return { accept: "application/json", "x-cg-pro-api-key": PRO_KEY };
  if (DEMO_KEY) return { accept: "application/json", "x-cg-demo-api-key": DEMO_KEY };
  return { accept: "application/json" };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * GET a CoinGecko path. Responses are cached by Next.js for `revalidate` seconds,
 * so repeated page views do not spend API calls. Returns null on any failure so a
 * missing signal never breaks the page; scoring simply ignores it.
 */
export async function cg<T>(path: string, revalidate = 300): Promise<T | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${BASE}${path}`, {
        headers: headers(),
        next: { revalidate },
      });
      if (res.status === 429) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      if (!res.ok) {
        console.warn(`[coingecko] ${res.status} ${path}`);
        return null;
      }
      return (await res.json()) as T;
    } catch (err) {
      console.warn(`[coingecko] failed ${path}`, err);
      await sleep(500);
    }
  }
  return null;
}

/** Run async jobs with limited concurrency, to respect the per-minute rate limit. */
export async function pool<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

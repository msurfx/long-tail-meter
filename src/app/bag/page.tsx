"use client";

import Link from "next/link";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { PublicKey } from "@solana/web3.js";
import { useCallback, useEffect, useState } from "react";
import { ChalkRing } from "@/components/Chalk";
import { Attribution, Card, CardTitle, Change, PILLAR_STROKES, TokenImg } from "@/components/ui";
import { usd } from "@/lib/format";
import { BookmarkPlus, ClipboardPaste, ExternalLink, Eye, Trash2, Wallet } from "lucide-react";
import { useLiveQuotes } from "@/lib/livePrices";

type SlimCoin = {
  id: string; symbol: string; name: string; image: string | null; mint: string | null;
  price: number; meter: number; driver: "attention" | "liquidity" | "narrative"; why: string; change24h: number | null;
};
type Holding = SlimCoin & { amount: number; valueUsd: number };
type Tracked = { address: string; label: string };

const CG_WALLET_TRACKING = "https://www.coingecko.com/en/portfolio?feature=wallet_tracking&sheet=wallet_tracking";
const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

const TOKEN_PROGRAMS = [
  new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"), // SPL Token
  new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"), // Token-2022
];

export default function BagPage() {
  const { connection } = useConnection();
  const { wallets, select, connect, disconnect, publicKey, wallet, connecting } = useWallet();
  const [coins, setCoins] = useState<SlimCoin[] | null>(null);
  const [manual, setManual] = useState("");
  const [owner, setOwner] = useState<PublicKey | null>(null);
  const [holdings, setHoldings] = useState<Holding[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [tracked, setTracked] = useState<Tracked[]>([]);
  const { quotes } = useLiveQuotes(["solana"]);
  const solPrice = quotes.solana?.price ?? null;

  // Tracked wallets live in this browser only.
  useEffect(() => {
    try {
      setTracked(JSON.parse(localStorage.getItem("nm-wallets") ?? "[]"));
    } catch {}
  }, []);
  const saveTracked = (list: Tracked[]) => {
    setTracked(list);
    try {
      localStorage.setItem("nm-wallets", JSON.stringify(list));
    } catch {}
  };

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setCoins(d.coins))
      .catch(() => setError("Could not load scores from the board."));
  }, []);

  useEffect(() => {
    if (publicKey) setOwner(publicKey);
  }, [publicKey]);

  // Connect once a wallet has been selected.
  useEffect(() => {
    if (wallet && !publicKey && !connecting) connect().catch(() => setError("The wallet did not connect."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet]);

  const scan = useCallback(async () => {
    if (!owner || !coins) return;
    setLoading(true);
    setError(null);
    try {
      connection.getBalance(owner).then((l) => setSolBalance(l / 1e9)).catch(() => setSolBalance(null));
      const byMint = new Map(coins.filter((c) => c.mint).map((c) => [c.mint!, c]));
      const amounts = new Map<string, number>();
      for (const programId of TOKEN_PROGRAMS) {
        const res = await connection.getParsedTokenAccountsByOwner(owner, { programId });
        for (const acc of res.value) {
          const info = acc.account.data.parsed?.info;
          const mint: string | undefined = info?.mint;
          const amt: number = info?.tokenAmount?.uiAmount ?? 0;
          if (mint && amt > 0) amounts.set(mint, (amounts.get(mint) ?? 0) + amt);
        }
      }
      const found: Holding[] = [];
      for (const [mint, amount] of amounts) {
        const c = byMint.get(mint);
        if (c) found.push({ ...c, amount, valueUsd: amount * c.price });
      }
      setHoldings(found.sort((a, b) => b.valueUsd - a.valueUsd));
    } catch {
      setError("The Solana RPC refused the lookup. Try again, or set NEXT_PUBLIC_SOLANA_RPC_URL to your own RPC.");
    } finally {
      setLoading(false);
    }
  }, [owner, coins, connection]);

  useEffect(() => {
    scan();
  }, [scan]);

  const installed = wallets.filter((w) => w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable);
  const total = holdings?.reduce((a, h) => a + h.valueUsd, 0) ?? 0;
  const solValue = solBalance != null && solPrice ? solBalance * solPrice : null;
  const isTracked = owner ? tracked.some((t) => t.address === owner.toBase58()) : false;
  const bagMeter = holdings?.length && total > 0 ? Math.round(holdings.reduce((a, h) => a + h.meter * h.valueUsd, 0) / total) : null;

  return (
    <div className="flex flex-col gap-8 max-w-[1100px] mx-auto">
      <div>
        <h1 className="font-chalk text-3xl md:text-5xl leading-tight">
          Wallet <span className="sol-text">tracker</span>
        </h1>
        <p className="opacity-75 mt-2 max-w-2xl">
          Track any Solana wallet without leaving the app: SOL balance, every meme coin it holds priced with CoinGecko data, and each coin&apos;s SolWired Daily meter score. Read-only: nothing is signed or sent.
        </p>
        <a
          href={CG_WALLET_TRACKING}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#8dc63f]/60 px-3 py-1.5 text-sm font-semibold text-[#8dc63f] hover:bg-[#8dc63f]/10 transition"
        >
          Also track it on CoinGecko <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid gap-6 md:grid-cols-2 pt-3">
        <Card fill="#b388ff" badge={1}>
          <CardTitle icon={Wallet}>Connect a wallet</CardTitle>
          {publicKey ? (
            <div className="flex flex-col gap-2">
              <div className="text-sm break-all">Connected: {publicKey.toBase58()}</div>
              <button onClick={() => disconnect()} className="pill self-start bg-white/10 text-white">
                Disconnect
              </button>
            </div>
          ) : installed.length ? (
            <div className="flex flex-wrap gap-2">
              {installed.map((w) => (
                <button key={w.adapter.name} onClick={() => select(w.adapter.name)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 font-bold">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.adapter.icon} alt="" width={20} height={20} />
                  {w.adapter.name}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm">
              No Solana wallet found in this browser. Install{" "}
              <a className="underline" href="https://phantom.com" target="_blank" rel="noreferrer">
                Phantom
              </a>{" "}
              or Solflare, or paste an address instead.
            </p>
          )}
        </Card>
        <Card fill="#14f195" badge={2}>
          <CardTitle icon={ClipboardPaste}>Or paste an address</CardTitle>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                setOwner(new PublicKey(manual.trim()));
                setError(null);
              } catch {
                setError("That is not a valid Solana address.");
              }
            }}
          >
            <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Solana wallet address" className="flex-1 min-w-0 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
            <button className="rounded-xl border border-white/10 bg-[#9945ff] px-4 font-bold text-white">Track</button>
          </form>
        </Card>
      </div>

      {tracked.length > 0 && (
        <Card fill="#00c2ff">
          <CardTitle icon={Eye} sub="Saved in this browser. Click one to load it.">Tracked wallets</CardTitle>
          <div className="flex flex-wrap gap-2">
            {tracked.map((t) => (
              <div key={t.address} className={`flex items-center gap-1 rounded-lg border px-1 ${owner?.toBase58() === t.address ? "border-[#14f195]" : "border-white/10"} bg-white/5`}>
                <button onClick={() => setOwner(new PublicKey(t.address))} className="px-2 py-1 text-sm font-semibold mono">
                  {t.label}
                </button>
                <button aria-label="Stop tracking" onClick={() => saveTracked(tracked.filter((x) => x.address !== t.address))} className="p-1 text-white/50 hover:text-[#ff5c8a]">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {error && <Card fill="#ff5c8a">{error}</Card>}

      {owner && (
        <Card>
          <div className="flex flex-wrap items-center gap-6">
            {bagMeter != null && <ChalkRing value={bagMeter} size={110} color="#14f195" />}
            <div>
              <CardTitle sub={short(owner.toBase58())}>Wallet overview</CardTitle>
              <div className="flex flex-wrap gap-5 mb-2">
                <div>
                  <div className="text-[11px] text-white/50">SOL balance</div>
                  <div className="mono font-semibold">{solBalance != null ? `${solBalance.toFixed(3)} SOL` : "–"}</div>
                  <div className="text-[11px] text-white/50">{solValue != null ? usd(solValue) : ""}</div>
                </div>
                <div>
                  <div className="text-[11px] text-white/50">Meme coins</div>
                  <div className="mono font-semibold">{usd(total)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-white/50">Tracked total</div>
                  <div className="mono font-semibold">{usd(total + (solValue ?? 0))}</div>
                </div>
              </div>
              {loading && <p>Reading the wallet…</p>}
              <div className="flex flex-wrap gap-2 mb-2">
                {!isTracked && (
                  <button
                    onClick={() => saveTracked([...tracked, { address: owner.toBase58(), label: short(owner.toBase58()) }])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold hover:bg-white/10"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" /> Track this wallet
                  </button>
                )}
                <a href={`https://solscan.io/account/${owner.toBase58()}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold hover:bg-white/10">
                  Solscan <ExternalLink className="w-3 h-3" />
                </a>
                <a href={CG_WALLET_TRACKING} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#8dc63f]/50 px-2.5 py-1 text-xs font-semibold text-[#8dc63f] hover:bg-[#8dc63f]/10">
                  CoinGecko wallet tracking <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              {holdings && !loading && (
                <p className="text-sm opacity-80">
                  {holdings.length ? `${holdings.length} scored coins worth ${usd(total)}. The ring is the value-weighted meter of the bag.` : "None of the coins on the board are in this wallet."}
                </p>
              )}
            </div>
          </div>
          {holdings && holdings.length > 0 && (
            <ul className="mt-5 flex flex-col divide-y divide-white/10">
              {holdings.map((h) => (
                <li key={h.id} className="py-3 flex flex-wrap items-center gap-3">
                  <TokenImg src={h.image} symbol={h.symbol} size={34} href={`/coin/${h.id}`} />
                  <Link href={`/coin/${h.id}`} className="font-bold w-24 hover:underline">
                    {h.symbol}
                  </Link>
                  <span className="text-sm opacity-80 w-32">{usd(h.valueUsd)}</span>
                  <Change v={h.change24h} />
                  <span className="text-xs opacity-60 mono">{h.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} {h.symbol}</span>
                  <a href={`https://www.coingecko.com/en/coins/${h.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[#8dc63f] hover:underline">
                    CoinGecko <ExternalLink className="w-3 h-3" />
                  </a>
                  <span className="ml-auto text-2xl font-black" style={{ color: PILLAR_STROKES[h.driver] }}>
                    {h.meter}
                  </span>
                  <p className="basis-full text-sm opacity-75">{h.why}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <div className="text-right">
        <Attribution />
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TokenImg } from "./ui";
import { Loader2, SendHorizontal } from "lucide-react";

type SlimCoin = { id: string; symbol: string; image: string | null; meter: number };
type Msg = { role: "user" | "assistant"; content: string; coinIds?: string[]; streaming?: boolean };

const SUGGESTIONS = [
  "What's the market thesis right now?",
  "Which coins have early money?",
  "Is AI memes heating up?",
  "Compare WIF vs BONK",
  "What's the news leaning?",
  "Where is the hype risk?",
];

let coinCache: Promise<SlimCoin[]> | null = null;
const loadCoins = () =>
  (coinCache ??= fetch("/api/dashboard")
    .then((r) => r.json())
    .then((d) => d.coins as SlimCoin[])
    .catch(() => []));

/** Minimal markdown: **bold**, $TICKER highlights and "- " bullets. */
function Rich({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-1">
      {text.split("\n").map((ln, i) => {
        if (!ln.trim()) return <div key={i} className="h-1" />;
        const bullet = /^\s*[-•]\s+/.test(ln);
        const body = ln.replace(/^\s*[-•]\s+/, "");
        const parts = body.split(/(\*\*[^*]+\*\*|\$[A-Z0-9]{2,12})/g).map((p, j) =>
          p.startsWith("**") ? (
            <strong key={j} className="text-white">
              {p.slice(2, -2)}
            </strong>
          ) : p.startsWith("$") ? (
            <span key={j} className="mono text-[#14f195]">
              {p}
            </span>
          ) : (
            <span key={j}>{p}</span>
          ),
        );
        return bullet ? (
          <div key={i} className="flex gap-2 pl-1">
            <span className="text-[#9945ff]">›</span>
            <span>{parts}</span>
          </div>
        ) : (
          <p key={i}>{parts}</p>
        );
      })}
    </div>
  );
}

export default function AskPanel({ compact = false }: { compact?: boolean }) {
  const [coins, setCoins] = useState<SlimCoin[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadCoins().then(setCoins);
  }, []);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [msgs]);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    setInput("");
    setBusy(true);
    const history = msgs.map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: "user", content: question }, { role: "assistant", content: "", streaming: true }]);
    try {
      const res = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: question, history }) });
      const coinIds = (res.headers.get("x-coins") ?? "").split(",").filter(Boolean);
      setMode(res.headers.get("x-mode"));
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: acc, coinIds, streaming: true }]);
      }
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: acc || "No answer came back. Try again.", coinIds }]);
    } catch {
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: "The analyst is offline right now. Try again in a moment." }]);
    } finally {
      setBusy(false);
    }
  }

  const byId = new Map(coins.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col">
      <div ref={scroller} className={`flex-1 overflow-y-auto pr-1 ${compact ? "max-h-[60vh]" : "max-h-[420px]"} min-h-[120px]`}>
        {msgs.length === 0 ? (
          <div className="text-sm text-white/60">
            <p className="mb-3">Ask about any coin, narrative or the market. Answers come from the live board, news and xStocks.</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => ask(s)} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs hover:border-[#9945ff] hover:text-white transition">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="self-end max-w-[85%] rounded-2xl rounded-br-sm bg-[#9945ff]/25 border border-[#9945ff]/40 px-3 py-2 text-sm">
                  {m.content}
                </div>
              ) : (
                <div key={i} className="max-w-[95%] text-sm text-white/85 leading-relaxed">
                  <div className="eyebrow mb-1 flex items-center gap-2">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#14f195]" /> Meter AI
                  </div>
                  <div className={m.streaming ? "caret" : ""}>
                    <Rich text={m.content} />
                  </div>
                  {!m.streaming && m.coinIds && m.coinIds.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {m.coinIds.map((id) => {
                        const c = byId.get(id);
                        return c ? (
                          <Link key={id} href={`/coin/${id}`} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs hover:border-[#14f195]">
                            <TokenImg src={c.image} symbol={c.symbol} size={16} />
                            <span className="font-semibold">{c.symbol}</span>
                            <span className="mono text-white/50">{c.meter}</span>
                          </Link>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
              ),
            )}
          </div>
        )}
      </div>
      <form
        className="mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-[#0e1030]/60 px-3 py-2 focus-within:border-[#9945ff]"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <span className="mono text-[#14f195] text-sm">›</span>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Why is $PENGU moving? What's next in AI memes?"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-white/30"
        />
        <button disabled={busy} className="inline-flex items-center gap-1 rounded-lg sol-gradient px-3 py-1 text-xs font-bold text-black disabled:opacity-50">
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><SendHorizontal className="w-3.5 h-3.5" /> Ask</>}
        </button>
      </form>
      {mode && <div className="mt-1 text-[10px] mono text-white/35">{mode === "claude" ? "Answered by Claude from live board data" : "Built-in analyst · live board data"}</div>}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TokenImg } from "./ui";
import { ArrowUp, Loader2, Sparkles } from "lucide-react";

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

  const form = (
    <form
      className="flex items-end gap-2 rounded-2xl border border-white/15 bg-[#0e1030]/60 p-2 pl-4 focus-within:border-[#9945ff] focus-within:shadow-[0_0_0_3px_rgba(153,69,255,0.15)] transition"
      onSubmit={(e) => {
        e.preventDefault();
        ask(input);
      }}
    >
      <textarea
        value={input}
        rows={1}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            ask(input);
          }
        }}
        placeholder="Ask Meter AI about any coin, narrative or the market. Try: Why is $PENGU moving?"
        className="flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-6 outline-none placeholder:text-white/35 max-h-40"
      />
      <button
        disabled={busy || !input.trim()}
        aria-label="Send"
        className="grid place-items-center w-10 h-10 shrink-0 rounded-xl sol-gradient text-black disabled:opacity-40 transition"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-5 h-5" />}
      </button>
    </form>
  );

  return (
    <div className="flex flex-col gap-3">
      {msgs.length > 0 && (
        <div ref={scroller} className={`overflow-y-auto pr-1 ${compact ? "max-h-[60vh]" : "max-h-[460px]"}`}>
          <div className="flex flex-col gap-4">
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="self-end max-w-[80%] rounded-2xl rounded-br-sm bg-[#9945ff]/25 border border-[#9945ff]/40 px-4 py-2 text-sm">
                  {m.content}
                </div>
              ) : (
                <div key={i} className="flex gap-3 max-w-[92%]">
                  <div className="grid place-items-center w-7 h-7 shrink-0 rounded-lg sol-gradient text-black">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-white/85 leading-relaxed min-w-0">
                    <div className={m.streaming ? "caret" : ""}>
                      <Rich text={m.content} />
                    </div>
                    {!m.streaming && m.coinIds && m.coinIds.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {m.coinIds.map((id) => {
                          const c = byId.get(id);
                          return c ? (
                            <Link key={id} href={`/coin/${id}`} className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-xs hover:border-[#14f195]">
                              <TokenImg src={c.image} symbol={c.symbol} size={16} />
                              <span className="font-semibold">{c.symbol}</span>
                              <span className="mono text-white/50">{c.meter}</span>
                            </Link>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      )}
      {form}
      <div className="flex flex-wrap items-center gap-2">
        {SUGGESTIONS.map((q) => (
          <button key={q} onClick={() => ask(q)} disabled={busy} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70 hover:border-[#9945ff] hover:text-white transition disabled:opacity-50">
            {q}
          </button>
        ))}
        <span className="ml-auto text-[10px] mono text-white/40">
          {mode === "claude" ? "Answered by Claude from live board data" : "Answers come from the live board, news and xStocks"}
        </span>
      </div>
    </div>
  );
}

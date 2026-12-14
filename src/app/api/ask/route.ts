import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";
import { getDashboard } from "@/lib/data";
import { analyse, contextFor } from "@/lib/analyst";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SYSTEM = `You are the analyst inside Narrative Meter, a Solana meme coin analytics app.
Answer the trader's question using only the live data in the <board> block: coin scores (meter 0-100 from attention 35%, liquidity 40%, narrative 25%), narratives, alerts, the market thesis, xStocks (tokenized stocks on Solana) and news headlines.
Be direct and brief: a one-line answer first, then at most 6 short bullet points with numbers. Write coins as $SYMBOL. If the data cannot answer the question, say so. Never invent prices, posts or news. This is analysis, not financial advice; do not tell people to buy or sell.`;

type Turn = { role: "user" | "assistant"; content: string };

function textStream(gen: (push: (s: string) => void) => Promise<void>, coinIds: string[], mode: string) {
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        await gen((s) => controller.enqueue(enc.encode(s)));
      } catch (e) {
        console.warn("[ask] stream failed", e);
        controller.enqueue(enc.encode("\n\n(The answer was cut short. Try again.)"));
      }
      controller.close();
    },
  });
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "x-coins": coinIds.join(","), "x-mode": mode, "cache-control": "no-store" },
  });
}

export async function POST(req: NextRequest) {
  const { q, history } = (await req.json()) as { q?: string; history?: Turn[] };
  const question = (q ?? "").toString().slice(0, 500).trim();
  if (!question) return new Response("Ask me something about the board.", { status: 400 });

  const d = await getDashboard();
  const local = analyse(question, d);

  // With an Anthropic key, Claude writes the answer from the same live context.
  if (process.env.ANTHROPIC_API_KEY) {
    const client = new Anthropic();
    const messages: Anthropic.Beta.BetaMessageParam[] = [
      ...(history ?? []).slice(-6).map((t) => ({ role: t.role, content: t.content.slice(0, 2000) })),
      { role: "user", content: `<board>${JSON.stringify(contextFor(d))}</board>\n\n${question}` },
    ];
    return textStream(
      async (push) => {
        const stream = client.beta.messages.stream({
          model: "claude-opus-5-5",
          max_tokens: 2000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low" },
          system: SYSTEM,
          messages,
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") push(event.delta.text);
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") push("\n\nI can't help with that one. Try asking about a coin, a narrative or the market.");
      },
      local.coinIds,
      "claude",
    );
  }

  // No key: the built-in analyst answers from the board, streamed word by word.
  return textStream(
    async (push) => {
      const parts = local.text.split(/(\s+)/);
      for (let i = 0; i < parts.length; i += 3) {
        push(parts.slice(i, i + 3).join(""));
        await new Promise((r) => setTimeout(r, 12));
      }
    },
    local.coinIds,
    "built-in",
  );
}

import { Suspense } from "react";
import { Tweet } from "react-tweet";
import type { NewsPost } from "@/lib/types";
import { ArrowUpRight, Newspaper } from "lucide-react";

// Accounts that move meme narratives. X's profile timeline embed no longer shows posts to logged-out
// visitors, so these link out to each account's live posts instead.
const ACCOUNTS = [
  { handle: "blknoiz06", name: "Ansem" },
  { handle: "MustStopMurad", name: "Murad" },
  { handle: "aeyakovenko", name: "toly" },
  { handle: "CryptoKaleo", name: "Kaleo" },
  { handle: "frankdegods", name: "Frank" },
  { handle: "solana", name: "Solana" },
];

const LEAN = { bullish: "#14f195", bearish: "#ff5c8a", neutral: "#8b8fa3" } as const;

function PostFallback({ p }: { p: NewsPost }) {
  return (
    <a href={p.url} target="_blank" rel="noreferrer" className="block rounded-xl border border-white/10 bg-white/5 p-3 text-sm hover:bg-white/10">
      <div className="font-semibold">@{p.handle}</div>
      <div className="text-xs text-white/60 mt-0.5 inline-flex items-center gap-1">Open the post on X <ArrowUpRight className="w-3 h-3" /></div>
    </a>
  );
}

/**
 * Real X posts that today's crypto stories are built on. The posts come from the articles themselves,
 * and render through react-tweet (X's public embed data), so they show without an X login and without the paid API.
 */
export default function XVoices({ posts }: { posts: NewsPost[] }) {
  return (
    <div className="flex flex-col gap-3">
      {posts.length === 0 ? (
        <p className="text-sm text-white/60">No X posts are embedded in the latest stories yet. Check back after the next news refresh.</p>
      ) : (
        <div className="flex flex-col gap-3 max-h-[900px] overflow-y-auto pr-1" data-theme="dark">
          {posts.map((p) => (
            <div key={p.id} className="flex flex-col">
              <a href={p.articleUrl} target="_blank" rel="noreferrer" className="flex items-start gap-1.5 text-[11px] text-white/60 hover:text-white mb-1">
                <Newspaper className="w-3.5 h-3.5 mt-px shrink-0" style={{ color: LEAN[p.lean] }} />
                <span className="line-clamp-2">
                  Cited by {p.source}: {p.articleTitle}
                </span>
              </a>
              <div className="xpost">
                <Suspense fallback={<PostFallback p={p} />}>
                  <Tweet id={p.id} fallback={<PostFallback p={p} />} components={{ TweetNotFound: () => <PostFallback p={p} /> }} />
                </Suspense>
              </div>
            </div>
          ))}
        </div>
      )}
      <div>
        <div className="text-[11px] text-white/50 mb-1.5">Live posts from the voices that move memes</div>
        <div className="flex flex-wrap gap-1.5">
          {ACCOUNTS.map((a) => (
            <a
              key={a.handle}
              href={`https://x.com/${a.handle}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2 py-0.5 text-xs font-semibold text-white/80 hover:bg-white/10"
            >
              {a.name} <ArrowUpRight className="w-3 h-3 opacity-60" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

import { Suspense } from "react";
import { Tweet } from "react-tweet";
import type { NewsPost } from "@/lib/types";
import { ArrowUpRight, Newspaper } from "lucide-react";
import VoicePicker from "./VoicePicker";

// Accounts that move meme narratives. Tapping one opens their posts inside the site: posts of theirs that
// today's news cites (always shown), plus X's official timeline embed (shown when the visitor is signed in to X).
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
      <VoicePicker
        accounts={ACCOUNTS.map((a) => ({ ...a, cited: posts.filter((p) => p.handle.toLowerCase() === a.handle.toLowerCase()).length }))}
        cited={Object.fromEntries(
          ACCOUNTS.map((a) => [
            a.handle,
            posts
              .filter((p) => p.handle.toLowerCase() === a.handle.toLowerCase())
              .map((p) => (
                <div key={p.id} className="xpost">
                  <Suspense fallback={<PostFallback p={p} />}>
                    <Tweet id={p.id} fallback={<PostFallback p={p} />} components={{ TweetNotFound: () => <PostFallback p={p} /> }} />
                  </Suspense>
                </div>
              )),
          ]),
        )}
      />
    </div>
  );
}

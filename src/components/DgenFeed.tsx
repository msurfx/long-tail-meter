"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";


/**
 * An X account, latest posts, through X's official free timeline embed (widgets.js).
 * No API key and no scraping: X renders the posts itself. If X blocks the embed for logged-out
 * visitors or the script can't load, a link to the account stays in place.
 */
export function XTimeline({ handle, blurb, height = 520 }: { handle: string; blurb?: string; height?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    const theme = document.documentElement.classList.contains("light") ? "light" : "dark";
    const el = box.current;
    if (!el) return;
    el.innerHTML = "";
    const a = document.createElement("a");
    a.className = "twitter-timeline";
    a.href = `https://twitter.com/${handle}`;
    a.setAttribute("data-height", String(height));
    a.setAttribute("data-theme", theme);
    a.setAttribute("data-chrome", "noheader nofooter noborders transparent");
    a.setAttribute("data-dnt", "true");
    a.textContent = `Posts by @${handle}`;
    el.appendChild(a);
    const done = () => setRendered(!!el.querySelector("iframe"));
    type Twttr = { widgets?: { load: (e?: HTMLElement) => Promise<unknown> } };
    const w = window as unknown as { twttr?: Twttr };
    if (!document.getElementById("x-widgets")) {
      const s = document.createElement("script");
      s.id = "x-widgets";
      s.async = true;
      s.src = "https://platform.twitter.com/widgets.js";
      document.body.appendChild(s);
    }
    // Wait for widgets.js (loaded once per page), then render this embed.
    let tries = 0;
    const poll = setInterval(() => {
      if (w.twttr?.widgets) {
        clearInterval(poll);
        w.twttr.widgets.load(el).then(() => setTimeout(done, 1500));
      } else if (++tries > 40) clearInterval(poll);
    }, 250);
    const t = setTimeout(done, 6000);
    return () => {
      clearTimeout(t);
      clearInterval(poll);
    };
  }, [handle, height]);
  return (
    <div>
      <div ref={box} className="dgen-embed rounded-lg overflow-hidden" />
      {!rendered && blurb && <p className="text-xs text-white/60 mt-1">{blurb}</p>}
      <a href={`https://x.com/${handle}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[#14f195] hover:underline">
        Open @{handle} on X <ArrowUpRight className="w-3 h-3" />
      </a>
    </div>
  );
}

export default function DgenFeed() {
  return <XTimeline handle="DegenerateNews" blurb="Fast meme and Solana headlines from DGen News, as they post them on X." />;
}

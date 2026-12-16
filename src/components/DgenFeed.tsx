"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";

const HANDLE = "DegenerateNews";

/**
 * DGen News (@DegenerateNews) through X's official free timeline embed (widgets.js).
 * No API key and no scraping: X renders the posts itself. If X blocks the embed for logged-out
 * visitors or the script can't load, a link to the account stays in place.
 */
export default function DgenFeed() {
  const box = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    const theme = document.documentElement.classList.contains("light") ? "light" : "dark";
    const el = box.current;
    if (!el) return;
    el.innerHTML = "";
    const a = document.createElement("a");
    a.className = "twitter-timeline";
    a.href = `https://twitter.com/${HANDLE}`;
    a.setAttribute("data-height", "520");
    a.setAttribute("data-theme", theme);
    a.setAttribute("data-chrome", "noheader nofooter noborders transparent");
    a.setAttribute("data-dnt", "true");
    a.textContent = `Posts by @${HANDLE}`;
    el.appendChild(a);
    const done = () => setRendered(!!el.querySelector("iframe"));
    type Twttr = { widgets?: { load: (e?: HTMLElement) => Promise<unknown> } };
    const w = window as unknown as { twttr?: Twttr };
    if (w.twttr?.widgets) {
      w.twttr.widgets.load(el).then(done);
    } else if (!document.getElementById("x-widgets")) {
      const s = document.createElement("script");
      s.id = "x-widgets";
      s.async = true;
      s.src = "https://platform.twitter.com/widgets.js";
      s.onload = () => setTimeout(done, 2500);
      document.body.appendChild(s);
    }
    const t = setTimeout(done, 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div>
      <div ref={box} className="dgen-embed rounded-lg overflow-hidden" />
      {!rendered && <p className="text-xs text-white/60 mt-1">Fast meme and Solana headlines from DGen News, as they post them on X.</p>}
      <a href={`https://x.com/${HANDLE}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[#14f195] hover:underline">
        Open @{HANDLE} on X <ArrowUpRight className="w-3 h-3" />
      </a>
    </div>
  );
}

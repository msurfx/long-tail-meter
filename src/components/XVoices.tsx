"use client";

import { useEffect, useRef, useState } from "react";

// Latest posts from accounts that move meme narratives, shown with X's official free embed.
// We do not scrape X: posts render straight from X in the visitor's browser.
const ACCOUNTS = [
  { handle: "blknoiz06", name: "Ansem" },
  { handle: "MustStopMurad", name: "Murad" },
  { handle: "aeyakovenko", name: "toly" },
  { handle: "solana", name: "Solana" },
  { handle: "coingecko", name: "CoinGecko" },
];

declare global {
  interface Window {
    twttr?: { widgets?: { load: (el?: HTMLElement) => void } };
  }
}

export default function XVoices() {
  const [active, setActive] = useState(ACCOUNTS[0]);
  const [loaded, setLoaded] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!document.getElementById("x-widgets")) {
      const s = document.createElement("script");
      s.id = "x-widgets";
      s.src = "https://platform.twitter.com/widgets.js";
      s.async = true;
      document.body.appendChild(s);
    }
  }, []);

  useEffect(() => {
    setLoaded(false);
    const el = box.current;
    if (!el) return;
    el.innerHTML = `<a class="twitter-timeline" data-theme="dark" data-height="560" data-chrome="noheader nofooter transparent" data-dnt="true" href="https://twitter.com/${active.handle}">Posts by @${active.handle}</a>`;
    let tries = 0;
    const t = setInterval(() => {
      tries++;
      if (window.twttr?.widgets) {
        window.twttr.widgets.load(el);
        clearInterval(t);
      }
      if (tries > 40) clearInterval(t);
    }, 250);
    const obs = new MutationObserver(() => {
      if (el.querySelector("iframe")) setLoaded(true);
    });
    obs.observe(el, { childList: true, subtree: true });
    return () => {
      clearInterval(t);
      obs.disconnect();
    };
  }, [active]);

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">
        {ACCOUNTS.map((a) => (
          <button
            key={a.handle}
            onClick={() => setActive(a)}
            className="pill"
            style={{ background: active.handle === a.handle ? "#b388ff1f" : "transparent", color: active.handle === a.handle ? "#b388ff" : "var(--muted)", borderColor: active.handle === a.handle ? "#b388ff" : "var(--line)" }}
          >
            {a.name}
          </button>
        ))}
      </div>
      <div ref={box} className="min-h-[200px] rounded-xl overflow-hidden" />
      {!loaded && (
        <p className="text-xs opacity-70 mt-2">
          Loading posts from X. If nothing appears, X may be asking you to sign in:{" "}
          <a className="underline" href={`https://x.com/${active.handle}`} target="_blank" rel="noreferrer">
            open @{active.handle} on X
          </a>
          .
        </p>
      )}
    </div>
  );
}

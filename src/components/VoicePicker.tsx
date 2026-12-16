"use client";

import { useState } from "react";
import { X as Close } from "lucide-react";
import { XTimeline } from "./DgenFeed";

type Account = { handle: string; name: string; cited: number };

/** Influencer chips that open the account's posts inside the site instead of sending people to X. */
export default function VoicePicker({ accounts, cited }: { accounts: Account[]; cited: Record<string, React.ReactNode> }) {
  const [open, setOpen] = useState<string | null>(null);
  const acc = accounts.find((a) => a.handle === open);
  return (
    <div>
      <div className="text-[11px] text-white/50 mb-1.5">Tap a voice to see their latest posts here</div>
      <div className="flex flex-wrap gap-1.5">
        {accounts.map((a) => (
          <button
            key={a.handle}
            onClick={() => setOpen(open === a.handle ? null : a.handle)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold transition ${
              open === a.handle ? "sol-gradient text-black border-transparent" : "border-white/15 text-white/80 hover:bg-white/10"
            }`}
          >
            {a.name}
            {a.cited > 0 && <span className="mono text-[10px] opacity-70">{a.cited}</span>}
          </button>
        ))}
      </div>
      {acc && (
        <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold">{acc.name} <span className="text-white/50 font-normal">@{acc.handle}</span></div>
            <button onClick={() => setOpen(null)} aria-label="Close" className="text-white/60 hover:text-white"><Close className="w-4 h-4" /></button>
          </div>
          {acc.cited > 0 && (
            <>
              <div className="text-[11px] uppercase tracking-wider text-white/50 mb-1">Cited in today&apos;s crypto news</div>
              <div className="flex flex-col gap-2 mb-3" data-theme="dark">{cited[acc.handle]}</div>
            </>
          )}
          <div className="text-[11px] uppercase tracking-wider text-white/50 mb-1">Latest posts</div>
          <XTimeline
            key={acc.handle}
            handle={acc.handle}
            height={480}
            blurb={
              acc.cited > 0
                ? "X shows this live timeline only to people signed in to X in this browser. The posts above, cited in today's news, always show."
                : "X shows this live timeline only to people signed in to X in this browser. None of their posts are cited in today's news yet."
            }
          />
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import AskPanel from "./AskPanel";
import { Bot, Sparkles, X } from "lucide-react";

/** Floating "Ask Meter AI" button, available on every page. */
export default function AskDock() {
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && (
        <div className="fixed bottom-20 right-4 z-[60] w-[min(440px,calc(100vw-2rem))] card p-4 bg-[#0b0d14]/95" style={{ "--accent": "#14f195" } as React.CSSProperties}>
          <div className="flex items-center justify-between mb-3">
            <div className="font-chalk flex items-center gap-2"><Bot className="w-4 h-4 text-[#14f195]" />Ask Meter AI</div>
            <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white text-sm" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>
          <AskPanel compact />
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-4 right-4 z-[60] flex items-center gap-2 rounded-full sol-gradient px-4 py-2.5 text-sm font-bold text-black shadow-[0_0_30px_rgba(153,69,255,0.55)] hover:scale-105 transition"
      >
        <Sparkles className="w-4 h-4" /> Ask Meter AI
      </button>
    </>
  );
}

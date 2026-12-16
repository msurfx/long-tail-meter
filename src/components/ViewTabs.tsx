"use client";

import { useEffect, useState } from "react";
import { LayoutDashboard, LineChart, Newspaper, Orbit } from "lucide-react";

const VIEWS = [
  { key: "all", label: "Everything", short: "All", Icon: LayoutDashboard },
  { key: "news", label: "News", short: "News", Icon: Newspaper },
  { key: "markets", label: "Markets", short: "Markets", Icon: LineChart },
  { key: "eco", label: "Sol Ecosystem", short: "Sol Eco", Icon: Orbit },
] as const;
type View = (typeof VIEWS)[number]["key"];

/**
 * Splits the dashboard into views without reloading: sections carry data-only="news" | "markets" | "all",
 * and CSS hides the ones that don't belong to the chosen view. The choice is kept in the URL (?view=).
 */
export default function ViewTabs({ children, eco }: { children: React.ReactNode; eco?: React.ReactNode }) {
  const [view, setView] = useState<View>("all");
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("view");
    if (v === "news" || v === "markets" || v === "eco") setView(v);
  }, []);
  const pick = (v: View) => {
    setView(v);
    const url = new URL(window.location.href);
    if (v === "all") url.searchParams.delete("view");
    else url.searchParams.set("view", v);
    window.history.replaceState(null, "", url);
  };
  return (
    <div data-view={view} className="flex flex-col gap-8">
      <div className="sticky top-9 z-30 -mx-4 md:-mx-8 px-4 md:px-8 py-2 bg-[#14163a]/80 backdrop-blur border-b border-white/10">
        <div className="flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1 w-full sm:w-auto sm:inline-flex">
          {VIEWS.map(({ key, label, short, Icon }) => (
            <button
              key={key}
              onClick={() => pick(key)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-xs sm:text-sm whitespace-nowrap font-semibold transition ${
                view === key ? "sol-gradient text-black" : "text-white/70 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 hidden sm:block" /> <span className="sm:hidden">{short}</span><span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>
      {view === "eco" ? eco : children}
    </div>
  );
}

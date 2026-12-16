"use client";

import { useEffect, useState } from "react";
import { LayoutDashboard, LineChart, Newspaper } from "lucide-react";

const VIEWS = [
  { key: "all", label: "Everything", Icon: LayoutDashboard },
  { key: "news", label: "News", Icon: Newspaper },
  { key: "markets", label: "Markets", Icon: LineChart },
] as const;
type View = (typeof VIEWS)[number]["key"];

/**
 * Splits the dashboard into views without reloading: sections carry data-only="news" | "markets" | "all",
 * and CSS hides the ones that don't belong to the chosen view. The choice is kept in the URL (?view=).
 */
export default function ViewTabs({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<View>("all");
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("view");
    if (v === "news" || v === "markets") setView(v);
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
          {VIEWS.map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => pick(key)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                view === key ? "sol-gradient text-black" : "text-white/70 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}

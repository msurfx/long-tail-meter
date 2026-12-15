"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

/** Light and dark switch. The choice is kept in localStorage and applied before paint by a script in the layout. */
export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setLight(root.classList.contains("light"));
    sync();
    // Keep every switch on the page in step when any one of them is used.
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  const flip = () => {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    try {
      localStorage.setItem("theme", next ? "light" : "dark");
    } catch {}
  };
  return (
    <button
      onClick={flip}
      aria-label={light ? "Switch to dark mode" : "Switch to light mode"}
      className={`inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold hover:bg-white/10 transition ${compact ? "px-2 py-1" : "px-3 py-1.5"}`}
    >
      {light ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
      {!compact && (light ? "Dark mode" : "Light mode")}
    </button>
  );
}

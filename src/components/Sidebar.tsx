import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import { Bot, BellRing, Gauge, LayoutDashboard, Newspaper, Table2, Target, Trophy, Wallet } from "lucide-react";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/#ask", label: "Ask Meter AI", icon: Bot },
  { href: "/#picks", label: "Top picks", icon: Target },
  { href: "/#feed", label: "Narrative feed", icon: Newspaper },
  { href: "/#leaderboards", label: "Top per pillar", icon: Trophy },
  { href: "/#coins", label: "Coins and filters", icon: Table2 },
  { href: "/#alerts", label: "Live alerts", icon: BellRing },
  { href: "/bag", label: "Wallet tracker", icon: Wallet },
];

export default function Sidebar() {
  return (
    <aside className="hidden lg:flex w-60 shrink-0 flex-col gap-6 border-r border-white/10 bg-[#14163a]/60 backdrop-blur px-4 py-6 sticky top-0 h-screen">
      <Link href="/" className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="MemeWire Daily" width={36} height={36} className="rounded-[9px]" />
        <div>
          <div className="font-chalk text-xl leading-none">MemeWire</div>
          <div className="font-chalk text-xl leading-none sol-text">Daily</div>
        </div>
      </Link>
      <nav className="flex flex-col gap-2">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className="flex items-center gap-3 rounded-xl border-2 border-transparent px-3 py-2 font-medium hover:bg-white/5 hover:text-white text-white/75 hover: transition"
          >
            <n.icon className="w-4 h-4 text-white/60" />
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto"><ThemeToggle /></div>
      <div className="card p-4 text-sm text-white/70" style={{ "--accent": "#9945ff" } as React.CSSProperties}>
        <div className="font-chalk text-base leading-none mb-1 flex items-center gap-2"><Gauge className="w-4 h-4 text-[#14f195]" />How it scores</div>
        <p>Meter = 35% attention + 40% liquidity + 25% narrative. Each signal is ranked against the other coins on the board.</p>
      </div>
      <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="text-xs text-white/60 hover:text-white">
        Data by CoinGecko
      </a>
    </aside>
  );
}

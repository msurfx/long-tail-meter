import Link from "next/link";
import SolanaLogo from "./SolanaLogo";

const NAV = [
  { href: "/", label: "Overview", icon: "◎" },
  { href: "/#feed", label: "Narrative feed", icon: "✦" },
  { href: "/#leaderboards", label: "Top per pillar", icon: "★" },
  { href: "/#coins", label: "Coins and filters", icon: "☰" },
  { href: "/#alerts", label: "Live alerts", icon: "⚡" },
  { href: "/bag", label: "Score my bag", icon: "◈" },
];

export default function Sidebar() {
  return (
    <aside className="hidden lg:flex w-60 shrink-0 flex-col gap-6 border-r-2 border-black/60 bg-black/20 px-4 py-6 sticky top-0 h-screen">
      <Link href="/" className="flex items-center gap-3">
        <SolanaLogo size={34} />
        <div>
          <div className="font-chalk text-xl leading-none">Narrative</div>
          <div className="font-chalk text-xl leading-none sol-text">Meter</div>
        </div>
      </Link>
      <nav className="flex flex-col gap-2">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className="flex items-center gap-3 rounded-xl border-2 border-transparent px-3 py-2 font-medium hover:border-black hover:bg-[var(--color-lilac)] hover:text-black hover:shadow-[4px_4px_0_0_#000] transition"
          >
            <span className="w-5 text-center">{n.icon}</span>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto card card-light bg-[var(--color-butter)]! p-4 text-sm">
        <div className="font-chalk text-base leading-none mb-1">How it scores</div>
        <p>Meter = 35% attention + 40% liquidity + 25% narrative. Each signal is ranked against the other coins on the board.</p>
      </div>
      <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="text-xs text-white/60 hover:text-white">
        Data by CoinGecko
      </a>
    </aside>
  );
}

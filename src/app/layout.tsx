import type { Metadata } from "next";
import { Caveat, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import WalletProviders from "@/components/WalletProviders";

const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: ["500", "700"] });
const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: "Narrative Meter · Solana meme coin analytics",
  description: "Scores Solana meme coins on attention, liquidity and narrative, and explains why they trend. Data by CoinGecko.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${caveat.variable} ${grotesk.variable} font-sans antialiased`}>
        <WalletProviders>
          <div className="flex min-h-screen">
            <Sidebar />
            <main className="flex-1 min-w-0 px-4 md:px-8 py-6">{children}</main>
          </div>
        </WalletProviders>
      </body>
    </html>
  );
}

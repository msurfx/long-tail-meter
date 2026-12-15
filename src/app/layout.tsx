import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import WalletProviders from "@/components/WalletProviders";
import { TickerTape } from "@/components/Live";
import AskDock from "@/components/AskDock";


const mono = JetBrains_Mono({ variable: "--font-mono-jb", subsets: ["latin"], weight: ["400", "600"] });
const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: "Narrative Meter · Solana meme coin analytics",
  description: "Scores Solana meme coins on attention, liquidity and narrative, and explains why they trend. Data by CoinGecko.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("theme")==="light")document.documentElement.classList.add("light")}catch(e){}`,
          }}
        />
      </head>
      <body className={`${grotesk.variable} ${mono.variable} font-sans antialiased`}>
        <WalletProviders>
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1 min-w-0">
              <TickerTape />
              <main className="px-4 md:px-8 py-6">{children}</main>
            </div>
          </div>
          <AskDock />
        </WalletProviders>
      </body>
    </html>
  );
}

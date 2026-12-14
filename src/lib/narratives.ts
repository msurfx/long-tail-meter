// Narrative buckets used for the niche filters. Each maps to a CoinGecko category id,
// whose 24h market cap change feeds the Narrative pillar.

export type Narrative = {
  key: string;
  label: string;
  categoryId: string;
  color: string; // pastel chip fill
  tradfi?: string; // xStock symbol (tokenized stock on Solana) linked to this narrative, if any
};

export const NARRATIVES: Narrative[] = [
  { key: "ai", label: "AI memes", categoryId: "ai-meme-coins", color: "#b388ff", tradfi: "nvdax" },
  { key: "dog", label: "Dogs", categoryId: "dog-themed-coins", color: "#ffd166" },
  { key: "cat", label: "Cats", categoryId: "cat-themed-coins", color: "#ff5c8a" },
  { key: "frog", label: "Frogs", categoryId: "frog-themed-coins", color: "#14f195" },
  { key: "politics", label: "Political", categoryId: "politifi", color: "#4cc9f0", tradfi: "spyx" },
  { key: "celebrity", label: "Celebrity", categoryId: "celebrity-themed-coins", color: "#ff9f45" },
  { key: "pumpfun", label: "Pump.fun", categoryId: "pump-fun", color: "#a3ff4c" },
];

export const SOLANA_MEME_CATEGORY = "solana-meme-coins";
export const TOKENIZED_STOCK_CATEGORY = "xstocks-ecosystem";

export const narrativeByKey = Object.fromEntries(NARRATIVES.map((n) => [n.key, n]));

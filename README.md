# SolWired Daily

**Live app:** https://memewiredaily.vercel.app/

**Live, deeper intel on Solana memes.** SolWired Daily scores every Solana meme coin from 0 to 100 on three pillars, explains in one sentence why it is moving, and suggests related coins riding the same narrative.

Built for the Solana Long Tail hackathon, track: Analytics, Data & Media with CoinGecko data. All of the app was built from 14 December 2026.

![Dashboard](docs/dashboard.png)

## Who it is for

A meme coin trader who sees a coin pumping and wants to know, before buying, whether the move has real fuel behind it: is it hype, real money, or a whole narrative moving?

## What it does

- **The Meter (0–100)** for the top Solana meme coins by volume:
  `Meter = 35% Attention + 40% Liquidity + 25% Narrative`. Each signal is ranked as a percentile against the other coins on the board.
  - **Attention:** CoinGecko trending searches, Solana trending pools, community sentiment votes, watchlist counts.
  - **Liquidity:** pool liquidity, DEX volume, turnover (volume ÷ liquidity), buys vs sells in 24h.
  - **Narrative:** the coin's narrative category momentum (AI memes, dogs, cats, political...), the global market, the fear and greed index, and TradFi through tokenized stocks on Solana (xStocks: NVDAx for AI coins, SPYx for political coins).
- **Market thesis:** a live read of the market (mood, leading narrative, money vs hype, news lean, TradFi) plus two lists: *Early money* (liquidity ahead of attention) and *Hype risk* (attention ahead of liquidity).
- **Narrative feed:** live headlines from Cointelegraph, Decrypt and CoinDesk RSS, tagged with the coins and narratives they mention and a bullish / bearish lean.
- **Voices on X:** latest posts from accounts that move meme narratives (Ansem, Murad, toly, Solana, CoinGecko) through X's official embed. They are shown, not scored: scoring X posts needs the paid X API.
- **Meter AI chat:** ask about any coin, narrative, early money, hype risk, the news or stocks. A built-in analyst answers from the live board for free; set `ANTHROPIC_API_KEY` and Claude (`claude-opus-5-5`) writes the answer from the same live data instead.
- **Live prices:** a CoinGecko-style ticker tape and price cells that refresh every 30 seconds and flash on each tick.
- **"Why it trended" card:** one plain sentence built only from live numbers.
- **Niche filters:** by narrative, by what drives the move (attention-led, money-led, narrative-led), TradFi-linked, and fresh pools.
- **Leaderboards:** top 10 coins for each pillar.
- **Live alerts:** price spikes, new trending entries, buy pressure, heavy turnover, thin liquidity, the leading narrative.
- **Related coins:** same narrative, trending in the same window, or a similar pillar profile with a lower meter.
- **Score my bag:** connect a Solana wallet (or paste an address) and every meme coin it holds is scored.

## How CoinGecko API is used

CoinGecko is the only market data source. Every number on screen comes from it.

| Endpoint | Used for |
| --- | --- |
| `/coins/markets?category=solana-meme-coins` | The coin universe: price, market cap, volume, 1h/24h/7d change, 7-day sparkline, logos |
| `/coins/markets?category=<narrative>` | Narrative membership for the filters (AI memes, dogs, cats, frogs, political, celebrity, pump.fun) |
| `/coins/{id}` | Solana mint address, sentiment votes, watchlist count |
| `/search/trending` | Attention: trending search rank |
| `/coins/categories` | Narrative momentum: category market cap change, Solana meme market cap and volume |
| `/global` | Global market cap change and the fear and greed index |
| `/simple/price` | SOL price |
| `/coins/markets?category=xstocks-ecosystem` | TradFi signal: tokenized stocks on Solana |
| `/onchain/networks/solana/tokens/multi/{mints}?include=top_pools` | Liquidity pillar: pool liquidity, DEX volume, buys and sells (needs a key) |
| `/simple/price` (every 30s) | Live prices and 24h change for the ticker tape and price cells |
| `/onchain/networks/solana/trending_pools` | Attention: coins whose pools are trending on Solana (needs a key) |

Calls run on the server only (the key never reaches the browser) and are cached by Next.js for 5 minutes to 6 hours, so a page view costs no API calls once warm. "Data by CoinGecko" attribution appears on every page.

## How Solana is used

1. **Solana onchain data:** liquidity, DEX volume, buy/sell counts and trending pools come from CoinGecko's onchain API on the `solana` network, keyed by each token's mint address.
2. **Wallet connection:** the "Score my bag" page connects Phantom, Solflare or any Wallet Standard wallet with the Solana wallet adapter, reads the wallet's SPL and Token-2022 balances from a Solana RPC, and scores each meme coin held. It is read-only and signs nothing.
3. **TradFi on Solana:** the TradFi signal uses xStocks, tokenized stocks issued on Solana.

## Run it locally

Requires Node.js 20 or newer.

```bash
git clone <this repo>
cd long-tail-meter
cp .env.example .env.local   # add your free CoinGecko Demo key
npm install
npm run dev                  # http://localhost:3000
```

Get a free Demo key at <https://www.coingecko.com/en/api/pricing> (Demo plan, no card needed). Without a key the app still runs on the keyless API, but onchain pool data is switched off and rate limits are tighter.

## Deploy to Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, no settings to change).
2. Add the environment variable `COINGECKO_DEMO_API_KEY` with your Demo key. Optionally add `NEXT_PUBLIC_SOLANA_RPC_URL`, and `ANTHROPIC_API_KEY` to have Claude answer in the chat.
3. Deploy.

## Screenshots

| | |
| --- | --- |
| ![Dashboard](docs/dashboard.png) | ![Coin page](docs/coin.png) |

## Stack

Next.js 15 (App Router, TypeScript), Tailwind CSS 4, rough.js for the animated SVG charts, Solana wallet adapter and `@solana/web3.js`.

## Notes and limits

- X posts are embedded with X's free official widget and are not scored, because the X API is paid. The Attention pillar uses free CoinGecko signals, and news lean comes from public RSS feeds.
- Scores rank coins against each other on the current board. They are a pattern read, not financial advice.

Data by [CoinGecko](https://www.coingecko.com/en/api).

## Sol Ecosystem tab

The same narrative-of-the-day method runs across Solana sectors beyond memes: RWA, DePIN, AI, DeFi, liquid staking, gaming and payments. Each sector is a CoinGecko category, limited to coins in CoinGecko's Solana Ecosystem list (stablecoins and treasury tokens left out). The sector of the day is a 40/40/20 blend of its market-cap weighted 24h move, its share of sector volume and its news mentions. Inside each sector, coins get a 0–100 leader score (40% liquidity, 35% momentum, 25% size) and a role (Momentum, Inflow, Hype risk, Heavyweight, Steady), which feed a one-paragraph conclusion.

## Top picks track record

`.github/workflows/track-record.yml` runs daily at 08:05 UTC. It calls `/api/snapshot` and appends that day's picks, with prices, to `track-record.json` on the `data` branch. The Markets tab prices every saved call against now and against SOL. Set the repo variable `SITE_URL` if the site moves off the default domain.

// The Solana mark: three slanted bars with the purple-to-green gradient.
export default function SolanaLogo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 88) / 101} viewBox="0 0 101 88" aria-label="Solana" role="img">
      <defs>
        <linearGradient id="solg" x1="8.5" y1="90" x2="89" y2="-3" gradientUnits="userSpaceOnUse">
          <stop offset="0.08" stopColor="#9945FF" />
          <stop offset="0.3" stopColor="#8752F3" />
          <stop offset="0.5" stopColor="#5497D5" />
          <stop offset="0.6" stopColor="#43B4CA" />
          <stop offset="0.72" stopColor="#28E0B9" />
          <stop offset="0.97" stopColor="#19FB9B" />
        </linearGradient>
      </defs>
      <path
        fill="url(#solg)"
        d="M100.48 69.38 83.81 86.8a3.87 3.87 0 0 1-2.84 1.2H1.94a1.94 1.94 0 0 1-1.42-3.27L17.2 67.31a3.87 3.87 0 0 1 2.83-1.2h79.03a1.94 1.94 0 0 1 1.42 3.27ZM83.81 34.3a3.87 3.87 0 0 0-2.84-1.2H1.94a1.94 1.94 0 0 0-1.42 3.27L17.2 53.8a3.87 3.87 0 0 0 2.83 1.2h79.03a1.94 1.94 0 0 0 1.42-3.27L83.81 34.3ZM1.94 21.8h79.03a3.87 3.87 0 0 0 2.84-1.2L100.48 3.2A1.94 1.94 0 0 0 99.06 0H20.03a3.87 3.87 0 0 0-2.83 1.2L.52 18.53a1.94 1.94 0 0 0 1.42 3.27Z"
      />
    </svg>
  );
}

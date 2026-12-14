export function usd(n: number | null | undefined, digits = 1): string {
  if (n == null || !isFinite(n)) return "–";
  const a = Math.abs(n);
  if (a >= 1e12) return `$${(n / 1e12).toFixed(digits)}T`;
  if (a >= 1e9) return `$${(n / 1e9).toFixed(digits)}B`;
  if (a >= 1e6) return `$${(n / 1e6).toFixed(digits)}M`;
  if (a >= 1e3) return `$${(n / 1e3).toFixed(digits)}K`;
  if (a >= 1) return `$${n.toFixed(2)}`;
  if (a === 0) return "$0";
  return `$${n.toPrecision(3)}`;
}

export function pct(n: number | null | undefined, digits = 1): string {
  if (n == null || !isFinite(n)) return "–";
  return `${n > 0 ? "+" : ""}${n.toFixed(digits)}%`;
}

export function num(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return "–";
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return `${Math.round(n)}`;
}

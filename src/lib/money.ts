// Money arrives as nano-USD in a decimal string. It never goes through
// `number`: a balance can be larger than Number.MAX_SAFE_INTEGER nano.

const NANO_PER_CENT = 10_000_000n;

const groupDigits = new Intl.NumberFormat("en-US");

/** "1840250000000" -> "$1,840.25". Rounds half up to the cent. */
export function formatNanoUsd(nano: string): string {
  const value = BigInt(nano);
  if (value < 0n) return `-${formatNanoUsd((-value).toString())}`;

  const cents = (value + NANO_PER_CENT / 2n) / NANO_PER_CENT;
  if (cents === 0n && value > 0n) return "<$0.01";

  const dollars = cents / 100n;
  const rest = (cents % 100n).toString().padStart(2, "0");
  return `$${groupDigits.format(dollars)}.${rest}`;
}

/** Sum of nano-USD strings, as a nano-USD string. */
export function sumNano(amounts: string[]): string {
  return amounts.reduce((total, amount) => total + BigInt(amount), 0n).toString();
}

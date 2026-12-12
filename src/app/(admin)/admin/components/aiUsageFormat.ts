/** US dollars, with four decimals for amounts under a dollar. */
export const usd = (n: number) => `$${n.toFixed(n > 0 && n < 1 ? 4 : 2)}`;

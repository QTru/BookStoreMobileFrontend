/** Money rules of a stock receipt, the same ones the server applies (StockReceiptMath.java). */

export const MAX_MONEY = 9999999999999.99;
/** Most editions on one receipt, and most copies of one edition. */
export const MAX_LINES = 200;
export const MAX_COPIES = 1_000_000;

/** A non-negative amount with at most 2 decimals, within what the database holds. */
export const isMoney = (value: string) => /^\d+(\.\d{1,2})?$/.test(value) && Number(value) <= MAX_MONEY;

/** Hundredths of a unit ("12.5" -> 1250n), exact, so rounding matches the server near the DECIMAL(15,2) limit. */
function hundredths(value: string | number): bigint {
  const parts = /^(\d+)(?:\.(\d{0,2}))?$/.exec(String(value));
  return parts ? BigInt(parts[1]) * 100n + BigInt((parts[2] ?? '').padEnd(2, '0')) : 0n;
}

/** Unit cost = cover price less the supplier's discount %, rounded half up to the hundredth. */
export function calculatedCost(cover: string | number, discountPercent: string | number): number {
  return Number((hundredths(cover) * (10000n - hundredths(discountPercent)) + 5000n) / 10000n) / 100;
}

const vndFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

const exactFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Like formatCurrency but keeps the dong's hundredths (a unit cost of 45333.33 -> "45.333,33 ₫"). */
export function formatCurrencyExact(amount: number): string {
  return exactFormatter.format(amount);
}

/** 86000 -> "86.000 ₫" */
export function formatCurrency(amount: number): string {
  return vndFormatter.format(amount);
}

/** 150000 -> "150k" (short label for price chips). */
export function formatShortVnd(amount: number): string {
  return amount >= 1000 ? `${Math.round(amount / 1000)}k` : String(amount);
}

import type { OrderStatus } from '@/types/order.types';

/** Chart colours: money in the shop's green, order counts in its orange, profit in blue. */
export const CHART = {
  revenue: '#1e3f3b',
  profit: '#2b7bb9',
  orders: '#d97736',
  grid: 'rgba(31,41,55,0.10)',
  axis: 'rgba(31,41,55,0.60)',
} as const;

/** Categorical colours, picked to stay apart for the common kinds of colour blindness. */
export const CATEGORY_COLORS = ['#1e3f3b', '#d97736', '#2b7bb9', '#8a6bbf', '#c9a227', '#b4456b', '#3f9d8c', '#6b7280'];

export const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: '#f59e0b',
  CONFIRMED: '#38bdf8',
  PROCESSING: '#0369a1',
  SHIPPING: '#6366f1',
  COMPLETED: '#1e3f3b',
  CANCELLED: '#9ca3af',
};

/** 1250000 -> "1.3M": axis ticks and tight cards, where the full amount would not fit (Hermes' Intl has no compact notation). */
export function compactNumber(n: number): string {
  const abs = Math.abs(n);
  const trim = (x: number) => String(Math.round(x * 10) / 10);
  if (abs >= 1e9) return `${trim(n / 1e9)}B`;
  if (abs >= 1e6) return `${trim(n / 1e6)}M`;
  if (abs >= 1e3) return `${trim(n / 1e3)}K`;
  return trim(n);
}

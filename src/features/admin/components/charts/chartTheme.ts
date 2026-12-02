import type { OrderStatus } from '@/types/order.types';

/** Chart colours: money in the shop's green, order counts in its orange, profit in blue. */
export const CHART = {
  revenue: '#1e3f3b',
  profit: '#2b7bb9',
  orders: '#d97736',
  grid: 'rgb(31 41 55 / 0.1)',
  axis: 'rgb(31 41 55 / 0.6)',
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

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

/** 1250000 -> "1.3M": axis ticks, where the full amount would not fit. */
export const compactNumber = (n: number) => compact.format(n);

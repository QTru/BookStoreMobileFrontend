import type { FormatType, SortOption } from '@/types/catalogue.types';

export const FORMAT_LABELS: Record<FormatType, string> = {
  PAPERBACK: 'Paperback',
  HARDCOVER: 'Hardcover',
  EBOOK: 'E-book',
  AUDIOBOOK: 'Audiobook',
};

export const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  rating: 'Top rated',
  title: 'Title A–Z',
  bestselling: 'Bestselling',
  discount: 'Biggest discount',
};

const LANGUAGE_LABELS: Record<string, string> = { vi: 'Vietnamese', en: 'English' };

export const languageLabel = (code: string) => LANGUAGE_LABELS[code] ?? code.toUpperCase();

export const PRICE_PRESETS: { label: string; min: number | null; max: number | null }[] = [
  { label: 'Under 100k', min: null, max: 100_000 },
  { label: '100k – 200k', min: 100_000, max: 200_000 },
  { label: '200k – 300k', min: 200_000, max: 300_000 },
  { label: 'Over 300k', min: 300_000, max: null },
];

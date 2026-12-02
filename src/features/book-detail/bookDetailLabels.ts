import type { AuthorRole, Variant } from '@/types/bookDetail.types';

export const ROLE_LABELS: Record<AuthorRole, string> = {
  AUTHOR: 'Author',
  TRANSLATOR: 'Translator',
  ILLUSTRATOR: 'Illustrator',
  EDITOR: 'Editor',
};

/** Below this many units a physical variant shows "Only N left". */
export const LOW_STOCK_THRESHOLD = 5;

export const isDigital = (variant: Variant) => variant.availableQuantity === null;

/** 85046759 -> "81.1 MB" */
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

/** Cheapest variant that can be bought now, else the cheapest one (variants come sorted by price). */
export function defaultVariant(variants: Variant[]): Variant | undefined {
  return variants.find((v) => v.inStock) ?? variants[0];
}

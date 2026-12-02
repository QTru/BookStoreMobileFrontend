import type { Variant } from '@/types/bookDetail.types';
import { isDigital } from '@/features/book-detail/bookDetailLabels';

export type LineGroup = 'now' | 'digital' | 'soldOut';

/**
 * Most copies of one edition the cart may hold. Only what is in stock can be sold: an order line
 * reserves stock (inventory.reserved_quantity <= stock_quantity) and cannot be split into
 * "some now, the rest later" (order_items is unique per order and edition, with one shipment).
 * - digital: 1 (one purchase gives the licence)
 * - physical: the unreserved stock, 0 when out of stock
 */
export function maxQuantity(variant: Variant): number {
  if (isDigital(variant)) return 1;
  return variant.inStock ? Math.max(0, variant.availableQuantity ?? 0) : 0;
}

/** A physical edition with nothing left to sell. */
export const isSoldOut = (variant: Variant) => maxQuantity(variant) === 0;

/** Cart section of a line. Sold-out lines stay in the cart (not counted) until removed or switched. */
export function lineGroup(variant: Variant): LineGroup {
  if (isDigital(variant)) return 'digital';
  return isSoldOut(variant) ? 'soldOut' : 'now';
}

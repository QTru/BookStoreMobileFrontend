import { calculatedCost } from '@/features/admin/receiptMath';
import type { FormatType } from '@/types/catalogue.types';
import type { ReceiptVariant, StockReceiptItem } from '@/types/admin.types';

/** One edition on the receipt being edited. Numbers are kept as the text typed, so half-typed values survive. */
export interface EditLine {
  variantId: number;
  title: string;
  sku: string;
  format: FormatType;
  coverImageUrl: string | null;
  /** Stock on hand now, for the admin's information. */
  stock: number;
  quantity: string;
  cover: string;
  /** Supplier discount, in percent. */
  discount: string;
  /** Only used when `manual`: the unit cost typed over the calculated one. */
  cost: string;
  manual: boolean;
}

export const lineFromItem = (item: StockReceiptItem): EditLine => ({
  variantId: item.variantId,
  title: item.title,
  sku: item.sku,
  format: item.format,
  coverImageUrl: item.coverImageUrl,
  stock: item.currentStock,
  quantity: String(item.quantity),
  cover: String(item.coverPrice),
  discount: String(item.discountPercentage),
  cost: String(item.unitCost),
  manual: item.unitCost !== calculatedCost(item.coverPrice, item.discountPercentage),
});

/** A new line starts at 1 copy, with the discount this supplier gave last time. */
export const lineFromVariant = (variant: ReceiptVariant): EditLine => ({
  variantId: variant.id,
  title: variant.title,
  sku: variant.sku,
  format: variant.format,
  coverImageUrl: variant.coverImageUrl,
  stock: variant.stock,
  quantity: '1',
  cover: String(variant.coverPrice),
  discount: String(variant.lastDiscount ?? 0),
  cost: '',
  manual: false,
});

/** Cost of one copy: typed by hand, or the cover price less the discount. */
export const unitCostOf = (line: EditLine) =>
  line.manual ? Number(line.cost) : calculatedCost(line.cover, line.discount);

export const copiesOf = (lines: EditLine[]) => lines.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);

/** Receipt value, summed in hundredths so cents never drift. */
export const totalOf = (lines: EditLine[]) =>
  lines.reduce((sum, line) => sum + Math.round((unitCostOf(line) || 0) * 100) * (Number(line.quantity) || 0), 0) / 100;

/** An idempotency key (random UUID v4). Hermes may lack `crypto.randomUUID`, so fall back to Math.random. */
export function newRequestKey(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = Math.floor(Math.random() * 16);
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

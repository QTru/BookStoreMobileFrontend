import type { Voucher } from '@/types/voucher.types';
import { formatCurrency } from '@/utils/formatCurrency';

// Same rules as the schema (Query #3.sql, vouchers): PERCENT and min_order_amount apply to the
// order subtotal, PERCENT is capped by max_discount_amount, and the discount never exceeds the
// subtotal. The server confirms the final amount at checkout.

export interface VoucherEligibility {
  eligible: boolean;
  /** What the voucher would take off this subtotal (0 when not eligible). */
  discount: number;
  /** Why it cannot be used, for the greyed-out list and error messages. */
  reason: string | null;
}

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB');

/** Discount for this subtotal, ignoring eligibility. */
export function voucherDiscount(voucher: Voucher, subtotal: number): number {
  const raw =
    voucher.discountType === 'PERCENT' ? Math.round((subtotal * voucher.discountValue) / 100) : voucher.discountValue;
  const capped = voucher.maxDiscountAmount === null ? raw : Math.min(raw, voucher.maxDiscountAmount);
  return Math.max(0, Math.min(capped, subtotal));
}

export function voucherEligibility(voucher: Voucher, subtotal: number): VoucherEligibility {
  const no = (reason: string): VoucherEligibility => ({ eligible: false, discount: 0, reason });
  switch (voucher.state) {
    case 'PAUSED':
      return no('Paused');
    case 'EXPIRED':
      return no(`Expired on ${formatDate(voucher.endsAt)}`);
    case 'NOT_STARTED':
      return no(`Starts ${formatDate(voucher.startsAt)}`);
    case 'USED_UP':
      return no('Fully redeemed');
    case 'AVAILABLE':
      break;
  }
  if (subtotal <= 0) return no('Add items to your cart first');
  if (subtotal < voucher.minOrderAmount) {
    return no(`Add ${formatCurrency(voucher.minOrderAmount - subtotal)} more`);
  }
  return { eligible: true, discount: voucherDiscount(voucher, subtotal), reason: null };
}

/** "15% off, up to 50.000 ₫" / "25.000 ₫ off". */
export function describeVoucher(voucher: Voucher): string {
  if (voucher.discountType === 'FIXED_AMOUNT') return `${formatCurrency(voucher.discountValue)} off`;
  const percent = `${voucher.discountValue}% off`;
  return voucher.maxDiscountAmount === null
    ? percent
    : `${percent}, up to ${formatCurrency(voucher.maxDiscountAmount)}`;
}

export const voucherValidUntil = (voucher: Voucher) => `Valid until ${formatDate(voucher.endsAt)}`;

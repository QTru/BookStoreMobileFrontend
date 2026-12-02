// Mirrors the backend records dto/voucher/VoucherResponse.java and VoucherState.java.

export type DiscountType = 'PERCENT' | 'FIXED_AMOUNT';

/** Whether the voucher can be used now, before looking at the order amount. */
export type VoucherState = 'AVAILABLE' | 'USED_UP' | 'NOT_STARTED' | 'EXPIRED' | 'PAUSED';

export interface Voucher {
  code: string;
  campaignName: string | null;
  discountType: DiscountType;
  /** Percent (15 = 15%) or an amount in VND. */
  discountValue: number;
  /** Cap for PERCENT vouchers; null = no cap. */
  maxDiscountAmount: number | null;
  minOrderAmount: number;
  /** Local date-times without zone, e.g. "2027-12-31T23:59:59". */
  startsAt: string;
  endsAt: string;
  /** null = no overall usage limit. */
  remainingUses: number | null;
  state: VoucherState;
}

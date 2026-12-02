import { useAppSelector } from '@/store/hooks';
import type { Voucher } from '@/types/voucher.types';
import { selectVoucherCode } from '../cartSlice';
import { useGetVouchersQuery, useLookupVoucherQuery } from '../services/voucherApi';
import { voucherEligibility, type VoucherEligibility } from '../voucherRules';

export interface AppliedVoucher {
  code: string;
  /** Undefined while loading, or when the code no longer exists. */
  voucher?: Voucher;
  loading: boolean;
  /** The code does not exist any more (404). */
  missing: boolean;
  eligibility: VoucherEligibility;
}

const NOT_YET: VoucherEligibility = { eligible: false, discount: 0, reason: null };

/**
 * The voucher saved in the cart, checked again against the current subtotal on every render.
 * It is looked up by code only when it is not among the vouchers running now (e.g. it expired).
 */
export function useAppliedVoucher(subtotal: number): AppliedVoucher | null {
  const code = useAppSelector(selectVoucherCode);
  const list = useGetVouchersQuery();
  const fromList = code ? list.data?.find((v) => v.code.toUpperCase() === code) : undefined;
  const lookup = useLookupVoucherQuery(code ?? '', { skip: !code || !list.data || !!fromList });

  if (!code) return null;
  const voucher = fromList ?? lookup.data;
  const missing = !voucher && lookup.isError && 'status' in lookup.error && lookup.error.status === 404;
  return {
    code,
    voucher,
    loading: !voucher && !missing && !lookup.isError,
    missing,
    eligibility: voucher
      ? voucherEligibility(voucher, subtotal)
      : { ...NOT_YET, reason: missing ? 'This voucher no longer exists' : null },
  };
}

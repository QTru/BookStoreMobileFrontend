import { baseApi } from '@/services/baseApi';
import { CACHE_LIFETIME_SEC } from '@/config/env';
import type { Voucher } from '@/types/voucher.types';

// Backend: BookStoreBackend controllers/VoucherController.java

export const voucherApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Vouchers running now; which ones fit the order is decided on the client (voucherRules). */
    getVouchers: build.query<Voucher[], void>({
      query: () => '/api/vouchers',
      providesTags: ['Voucher'],
      keepUnusedDataFor: CACHE_LIFETIME_SEC,
    }),

    /** One code, whatever its state (expired, upcoming, paused...); fails with 404 when unknown. */
    lookupVoucher: build.query<Voucher, string>({
      query: (code) => `/api/vouchers/${encodeURIComponent(code)}`,
    }),
  }),
});

export const { useGetVouchersQuery, useLookupVoucherQuery, useLazyLookupVoucherQuery } = voucherApi;

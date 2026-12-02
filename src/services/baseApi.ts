import { createApi } from '@reduxjs/toolkit/query/react';
import { CACHE_LIFETIME_SEC } from '@/config/env';
import { axiosBaseQuery } from './axiosBaseQuery';

/**
 * Root RTK Query API. Each feature adds its endpoints with injectEndpoints
 * (features/<feature>/services/*Api.ts) and shares this cache.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery(),
  tagTypes: [
    'Book',
    'Catalogue',
    'Reviews',
    'Voucher',
    'Address',
    'Order',
    'Wishlist',
    'Library',
    'AdminBook',
    'AdminCategory',
    'AdminAccount',
    'AdminSupplier',
    'AdminOrder',
    'AdminShipment',
    'AdminLookups',
    'AdminReceipt',
    'AdminReceiptLookups',
  ],
  keepUnusedDataFor: CACHE_LIFETIME_SEC,
  // Need setupListeners() in store/index.ts.
  refetchOnFocus: true,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});

import { baseApi } from '@/services/baseApi';
import type { CartLine, CartResponse, MergeStrategy } from '@/types/cart.types';

// Backend: controllers/CartController.java. Only for signed-in customers: guests keep the cart in
// device storage. Every call answers with the whole cart as checked by the server. Called from
// features/cart/cartSync.ts, not from components.

const CART = '/api/accounts/me/cart';

type LineInput = Pick<CartLine, 'variantId' | 'quantity' | 'addedAt'>;

export const cartApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** The account id only keys the cache (another user on this browser never reads it). */
    getCart: build.query<CartResponse, number>({
      query: () => CART,
      keepUnusedDataFor: 0,
    }),
    addCartLine: build.mutation<CartResponse, { variantId: number; quantity: number }>({
      query: (data) => ({ url: `${CART}/lines`, method: 'POST', data }),
    }),
    setCartLineQuantity: build.mutation<CartResponse, { variantId: number; quantity: number }>({
      query: ({ variantId, quantity }) => ({ url: `${CART}/lines/${variantId}`, method: 'PUT', data: { quantity } }),
    }),
    changeCartLineVariant: build.mutation<CartResponse, { fromId: number; toId: number }>({
      query: ({ fromId, toId }) => ({
        url: `${CART}/lines/${fromId}/variant`,
        method: 'PUT',
        data: { toVariantId: toId },
      }),
    }),
    removeCartLine: build.mutation<CartResponse, number>({
      query: (variantId) => ({ url: `${CART}/lines/${variantId}`, method: 'DELETE' }),
    }),
    replaceCart: build.mutation<CartResponse, { lines: LineInput[]; voucherCode: string | null }>({
      query: (data) => ({ url: CART, method: 'PUT', data }),
    }),
    clearServerCart: build.mutation<CartResponse, void>({
      query: () => ({ url: CART, method: 'DELETE' }),
    }),
    applyCartVoucher: build.mutation<CartResponse, string>({
      query: (code) => ({ url: `${CART}/voucher`, method: 'PUT', data: { code } }),
    }),
    removeCartVoucher: build.mutation<CartResponse, void>({
      query: () => ({ url: `${CART}/voucher`, method: 'DELETE' }),
    }),
    mergeCart: build.mutation<
      CartResponse,
      { lines: LineInput[]; voucherCode: string | null; strategy: MergeStrategy }
    >({
      query: (data) => ({ url: `${CART}/merge`, method: 'POST', data }),
    }),
  }),
});

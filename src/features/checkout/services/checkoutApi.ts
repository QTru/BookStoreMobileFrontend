import { baseApi } from '@/services/baseApi';
import type { CheckoutQuote, PaymentOutcome, PlaceOrderInput, PlaceOrderResult } from '@/types/checkout.types';
import type { OrderDetail } from '@/types/order.types';

// Backend: controllers/CheckoutController.java (quote) and MyOrderController.java (place, simulated payment).

const ORDERS = '/api/accounts/me/orders';

export const checkoutApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** The account id only keys the cache. Always fetched fresh: prices and stock move. */
    getCheckoutQuote: build.query<CheckoutQuote, number>({
      query: () => '/api/accounts/me/checkout',
      keepUnusedDataFor: 0,
    }),

    placeOrder: build.mutation<PlaceOrderResult, PlaceOrderInput>({
      query: (data) => ({ url: ORDERS, method: 'POST', data }),
      invalidatesTags: ['Order'],
    }),

    /** Demo payment page: no payment provider is called. */
    simulatePayment: build.mutation<OrderDetail, { code: string; outcome: PaymentOutcome }>({
      query: ({ code, outcome }) => ({
        url: `${ORDERS}/${encodeURIComponent(code)}/payments/simulate`,
        method: 'POST',
        data: { outcome },
      }),
      invalidatesTags: ['Order'],
    }),

    /** Gives up an order paid online before paying it (stock and voucher are given back). */
    cancelUnpaidOrder: build.mutation<OrderDetail, string>({
      query: (code) => ({ url: `${ORDERS}/${encodeURIComponent(code)}/cancel`, method: 'POST' }),
      invalidatesTags: ['Order'],
    }),
  }),
});

export const {
  useGetCheckoutQuoteQuery,
  usePlaceOrderMutation,
  useSimulatePaymentMutation,
  useCancelUnpaidOrderMutation,
} = checkoutApi;

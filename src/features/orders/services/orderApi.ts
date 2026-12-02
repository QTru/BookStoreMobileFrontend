import { baseApi } from '@/services/baseApi';
import type { Page } from '@/types/catalogue.types';
import type { OrderCounts, OrderDetail, OrderStatus, OrderSummary } from '@/types/order.types';

// Backend: controllers/MyOrderController.java (read only).

const ORDERS = '/api/accounts/me/orders';
export const ORDERS_PAGE_SIZE = 10;

/**
 * Every query takes the account id, so another user signing in on this browser never reads these
 * cache entries (the request itself sends the token from the store).
 */
export const orderApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMyOrders: build.query<Page<OrderSummary>, { accountId: number; statuses: OrderStatus[]; page: number }>({
      query: ({ statuses, page }) => ({
        url: ORDERS,
        params: { status: statuses, page, size: ORDERS_PAGE_SIZE },
      }),
      providesTags: ['Order'],
    }),

    getOrderCounts: build.query<OrderCounts, number>({
      query: () => `${ORDERS}/counts`,
      providesTags: ['Order'],
    }),

    getMyOrder: build.query<OrderDetail, { accountId: number; code: string }>({
      query: ({ code }) => `${ORDERS}/${encodeURIComponent(code)}`,
      providesTags: ['Order'],
    }),
  }),
});

export const { useGetMyOrdersQuery, useGetOrderCountsQuery, useGetMyOrderQuery } = orderApi;

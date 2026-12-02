import { baseApi } from '@/services/baseApi';
import type { FacetOption, Page } from '@/types/catalogue.types';
import type { OrderCounts } from '@/types/order.types';
import type {
  AccountListQuery,
  AccountUpdateInput,
  AdminAccountDetail,
  AdminAccountRow,
  AdminBookDetail,
  AdminBookRow,
  AdminCategory,
  AdminDashboard,
  AdminLookups,
  AdminOrderDetail,
  AdminOrderRow,
  AdminShipment,
  AdminShipmentDetail,
  AdminStats,
  AdminSupplier,
  BookInput,
  BookListQuery,
  BookStatus,
  CategoryInput,
  ConfirmAllResult,
  OrderListQuery,
  ReceiptListQuery,
  ReceiptLookups,
  ReceiptSaveInput,
  ReceiptVariant,
  ShipmentCounts,
  ShipmentCreateInput,
  ShipmentItem,
  ShipmentListQuery,
  ShipmentStatusInput,
  ShipmentUpdateInput,
  StatsQuery,
  StockReceiptDetail,
  StockReceiptRow,
  SupplierInput,
  SupplierListQuery,
  Usage,
  VariantInput,
} from '@/types/admin.types';

// Backend: controllers/admin/AdminCatalogController.java, AdminPeopleController.java,
// AdminSupplierController.java, AdminShipmentController.java and AdminStockReceiptController.java (ADMIN only).

const A = '/api/admin';
const R = `${A}/stock-receipts`;
const S = `${A}/shipments`;
// Confirming an order opens its package; a package moving on changes the order, the stock and the customer's view.
const ORDER_CONFIRMED = ['AdminOrder', 'AdminShipment', 'Order'] as const;
const SHIPMENT_CHANGES = ['AdminShipment', 'AdminOrder', 'Order', 'AdminBook', 'Book', 'Catalogue'] as const;
// A supplier shows in the receipt form's choices, the list's filter and on its receipts.
const SUPPLIER_CHANGES = ['AdminSupplier', 'AdminReceiptLookups', 'AdminReceipt'] as const;
// A receipt changes stock: books (stock, low-stock list), the store's availability and its own lists.
const RECEIPT_CHANGES = ['AdminReceipt', 'AdminReceiptLookups', 'AdminBook', 'Book', 'Catalogue'] as const;

/** Query params without empty values (the backend treats a missing param as "any"). */
const params = (query: object) =>
  Object.fromEntries(Object.entries(query).filter(([, v]) => v !== '' && v !== null && v !== undefined));

export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ==================== dashboard / lookups ====================
    getAdminDashboard: build.query<AdminDashboard, void>({
      query: () => `${A}/dashboard`,
      providesTags: ['AdminOrder', 'AdminBook', 'AdminAccount'],
    }),
    getAdminStats: build.query<AdminStats, StatsQuery>({
      query: (range) => ({ url: `${A}/stats`, params: params(range) }),
      providesTags: ['AdminOrder'],
    }),
    getAdminLookups: build.query<AdminLookups, void>({
      query: () => `${A}/lookups`,
      providesTags: ['AdminLookups'],
    }),
    createAuthor: build.mutation<FacetOption, string>({
      query: (name) => ({ url: `${A}/authors`, method: 'POST', data: { name } }),
      invalidatesTags: ['AdminLookups'],
    }),
    createPublisher: build.mutation<FacetOption, string>({
      query: (name) => ({ url: `${A}/publishers`, method: 'POST', data: { name } }),
      invalidatesTags: ['AdminLookups'],
    }),

    // ==================== categories ====================
    getAdminCategories: build.query<AdminCategory[], { q: string; usage: Usage }>({
      query: (query) => ({ url: `${A}/categories`, params: params(query) }),
      providesTags: ['AdminCategory'],
    }),
    createCategory: build.mutation<AdminCategory, CategoryInput>({
      query: (data) => ({ url: `${A}/categories`, method: 'POST', data }),
      invalidatesTags: ['AdminCategory', 'AdminLookups', 'Catalogue'],
    }),
    updateCategory: build.mutation<AdminCategory, CategoryInput & { id: number }>({
      query: ({ id, ...data }) => ({ url: `${A}/categories/${id}`, method: 'PUT', data }),
      invalidatesTags: ['AdminCategory', 'AdminLookups', 'AdminBook', 'Catalogue'],
    }),
    deleteCategory: build.mutation<void, number>({
      query: (id) => ({ url: `${A}/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: ['AdminCategory', 'AdminLookups', 'Catalogue'],
    }),

    // ==================== products ====================
    getAdminBooks: build.query<Page<AdminBookRow>, BookListQuery>({
      query: (query) => ({ url: `${A}/books`, params: params(query) }),
      providesTags: ['AdminBook'],
    }),
    getAdminBook: build.query<AdminBookDetail, number>({
      query: (id) => `${A}/books/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'AdminBook', id }],
    }),
    createBook: build.mutation<AdminBookDetail, BookInput>({
      query: (data) => ({ url: `${A}/books`, method: 'POST', data }),
      invalidatesTags: ['AdminBook', 'AdminCategory', 'Catalogue', 'Book'],
    }),
    updateBook: build.mutation<AdminBookDetail, BookInput & { id: number }>({
      query: ({ id, ...data }) => ({ url: `${A}/books/${id}`, method: 'PUT', data }),
      invalidatesTags: ['AdminBook', 'AdminCategory', 'Catalogue', 'Book'],
    }),
    setBookStatus: build.mutation<AdminBookDetail, { id: number; status: BookStatus }>({
      query: ({ id, status }) => ({ url: `${A}/books/${id}/status`, method: 'PATCH', data: { status } }),
      invalidatesTags: ['AdminBook', 'Catalogue', 'Book'],
    }),
    deleteBook: build.mutation<void, number>({
      query: (id) => ({ url: `${A}/books/${id}`, method: 'DELETE' }),
      invalidatesTags: ['AdminBook', 'AdminCategory', 'Catalogue', 'Book'],
    }),
    addVariant: build.mutation<AdminBookDetail, VariantInput & { bookId: number }>({
      query: ({ bookId, ...data }) => ({ url: `${A}/books/${bookId}/variants`, method: 'POST', data }),
      invalidatesTags: ['AdminBook', 'Catalogue', 'Book'],
    }),
    updateVariant: build.mutation<AdminBookDetail, VariantInput & { id: number }>({
      query: ({ id, ...data }) => ({ url: `${A}/variants/${id}`, method: 'PUT', data }),
      invalidatesTags: ['AdminBook', 'Catalogue', 'Book'],
    }),
    deleteVariant: build.mutation<AdminBookDetail, number>({
      query: (id) => ({ url: `${A}/variants/${id}`, method: 'DELETE' }),
      invalidatesTags: ['AdminBook', 'Catalogue', 'Book'],
    }),

    // ==================== accounts ====================
    getAdminAccounts: build.query<Page<AdminAccountRow>, AccountListQuery>({
      query: (query) => ({ url: `${A}/accounts`, params: params(query) }),
      providesTags: ['AdminAccount'],
    }),
    getAdminAccount: build.query<AdminAccountDetail, number>({
      query: (id) => `${A}/accounts/${id}`,
      providesTags: ['AdminAccount'],
    }),
    updateAccount: build.mutation<AdminAccountDetail, AccountUpdateInput & { id: number }>({
      query: ({ id, ...data }) => ({ url: `${A}/accounts/${id}`, method: 'PUT', data }),
      invalidatesTags: ['AdminAccount', 'AdminOrder'],
    }),
    deleteAccount: build.mutation<void, number>({
      query: (id) => ({ url: `${A}/accounts/${id}`, method: 'DELETE' }),
      invalidatesTags: ['AdminAccount'],
    }),

    // ==================== suppliers ====================
    getAdminSuppliers: build.query<Page<AdminSupplier>, SupplierListQuery>({
      query: (query) => ({ url: `${A}/suppliers`, params: params(query) }),
      providesTags: ['AdminSupplier'],
    }),
    createSupplier: build.mutation<AdminSupplier, SupplierInput>({
      query: (data) => ({ url: `${A}/suppliers`, method: 'POST', data }),
      invalidatesTags: SUPPLIER_CHANGES,
    }),
    updateSupplier: build.mutation<AdminSupplier, SupplierInput & { id: number }>({
      query: ({ id, ...data }) => ({ url: `${A}/suppliers/${id}`, method: 'PUT', data }),
      invalidatesTags: SUPPLIER_CHANGES,
    }),
    deleteSupplier: build.mutation<void, number>({
      query: (id) => ({ url: `${A}/suppliers/${id}`, method: 'DELETE' }),
      invalidatesTags: SUPPLIER_CHANGES,
    }),

    // ==================== orders ====================
    getAdminOrders: build.query<Page<AdminOrderRow>, OrderListQuery>({
      query: (query) => ({ url: `${A}/orders`, params: params(query) }),
      providesTags: ['AdminOrder'],
    }),
    getAdminOrderCounts: build.query<OrderCounts, Omit<OrderListQuery, 'status' | 'sort' | 'page'>>({
      query: (query) => ({ url: `${A}/orders/counts`, params: params(query) }),
      providesTags: ['AdminOrder'],
    }),
    getAdminOrder: build.query<AdminOrderDetail, string>({
      query: (code) => `${A}/orders/${encodeURIComponent(code)}`,
      providesTags: ['AdminOrder'],
    }),

    confirmOrder: build.mutation<AdminOrderDetail, string>({
      query: (code) => ({ url: `${A}/orders/${encodeURIComponent(code)}/confirm`, method: 'POST' }),
      invalidatesTags: ORDER_CONFIRMED,
    }),
    confirmAllOrders: build.mutation<ConfirmAllResult, void>({
      query: () => ({ url: `${A}/orders/confirm-all`, method: 'POST' }),
      invalidatesTags: ORDER_CONFIRMED,
    }),

    // ==================== shipments ====================
    getAdminShipments: build.query<Page<AdminShipment>, ShipmentListQuery>({
      query: (query) => ({ url: S, params: params(query) }),
      providesTags: ['AdminShipment'],
    }),
    getAdminShipmentCounts: build.query<ShipmentCounts, Pick<ShipmentListQuery, 'q' | 'carrier'>>({
      query: (query) => ({ url: `${S}/counts`, params: params(query) }),
      providesTags: ['AdminShipment'],
    }),
    getAdminShipment: build.query<AdminShipmentDetail, number>({
      query: (id) => `${S}/${id}`,
      providesTags: ['AdminShipment'],
    }),
    getShipmentCarriers: build.query<string[], void>({
      query: () => `${S}/carriers`,
      providesTags: ['AdminShipment'],
    }),
    getAssignableItems: build.query<ShipmentItem[], string>({
      query: (orderCode) => ({ url: `${S}/assignable`, params: { orderCode } }),
      providesTags: ['AdminShipment'],
    }),
    createShipment: build.mutation<AdminShipmentDetail, ShipmentCreateInput>({
      query: (data) => ({ url: S, method: 'POST', data }),
      invalidatesTags: ['AdminShipment', 'AdminOrder', 'Order'],
    }),
    updateShipment: build.mutation<AdminShipmentDetail, ShipmentUpdateInput & { id: number }>({
      query: ({ id, ...data }) => ({ url: `${S}/${id}`, method: 'PUT', data }),
      invalidatesTags: ['AdminShipment', 'AdminOrder', 'Order'],
    }),
    changeShipmentStatus: build.mutation<AdminShipmentDetail, ShipmentStatusInput & { id: number }>({
      query: ({ id, ...data }) => ({ url: `${S}/${id}/status`, method: 'PUT', data }),
      invalidatesTags: SHIPMENT_CHANGES,
    }),
    deleteShipment: build.mutation<void, number>({
      query: (id) => ({ url: `${S}/${id}`, method: 'DELETE' }),
      invalidatesTags: ['AdminShipment', 'AdminOrder', 'Order'],
    }),

    // ==================== stock receipts ====================
    getAdminReceipts: build.query<Page<StockReceiptRow>, ReceiptListQuery>({
      query: (query) => ({ url: R, params: params(query) }),
      providesTags: ['AdminReceipt'],
    }),
    getAdminReceipt: build.query<StockReceiptDetail, number>({
      query: (id) => `${R}/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'AdminReceipt', id }],
    }),
    getReceiptLookups: build.query<ReceiptLookups, void>({
      query: () => `${R}/lookups`,
      providesTags: ['AdminReceiptLookups'],
    }),
    getReceiptVariants: build.query<ReceiptVariant[], { q: string; supplierId: number }>({
      query: (query) => ({ url: `${R}/variants`, params: params(query) }),
      providesTags: ['AdminBook'],
    }),
    createReceipt: build.mutation<StockReceiptDetail, ReceiptSaveInput>({
      query: (data) => ({ url: R, method: 'POST', data }),
      invalidatesTags: RECEIPT_CHANGES,
    }),
    updateReceipt: build.mutation<StockReceiptDetail, ReceiptSaveInput & { id: number }>({
      query: ({ id, ...data }) => ({ url: `${R}/${id}`, method: 'PUT', data }),
      invalidatesTags: RECEIPT_CHANGES,
    }),
    confirmReceipt: build.mutation<StockReceiptDetail, { id: number; revision: string }>({
      query: ({ id, revision }) => ({ url: `${R}/${id}/confirm`, method: 'POST', data: { revision } }),
      invalidatesTags: RECEIPT_CHANGES,
    }),
    cancelReceipt: build.mutation<StockReceiptDetail, { id: number; revision: string }>({
      query: ({ id, revision }) => ({ url: `${R}/${id}/cancel`, method: 'POST', data: { revision } }),
      invalidatesTags: ['AdminReceipt'],
    }),
  }),
});

export const {
  useGetAdminDashboardQuery,
  useGetAdminStatsQuery,
  useGetAdminLookupsQuery,
  useCreateAuthorMutation,
  useCreatePublisherMutation,
  useGetAdminCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useGetAdminBooksQuery,
  useGetAdminBookQuery,
  useCreateBookMutation,
  useUpdateBookMutation,
  useSetBookStatusMutation,
  useDeleteBookMutation,
  useAddVariantMutation,
  useUpdateVariantMutation,
  useDeleteVariantMutation,
  useGetAdminAccountsQuery,
  useGetAdminAccountQuery,
  useUpdateAccountMutation,
  useDeleteAccountMutation,
  useGetAdminSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useGetAdminOrdersQuery,
  useGetAdminOrderCountsQuery,
  useGetAdminOrderQuery,
  useConfirmOrderMutation,
  useConfirmAllOrdersMutation,
  useGetAdminShipmentsQuery,
  useGetAdminShipmentCountsQuery,
  useGetAdminShipmentQuery,
  useGetShipmentCarriersQuery,
  useGetAssignableItemsQuery,
  useCreateShipmentMutation,
  useUpdateShipmentMutation,
  useChangeShipmentStatusMutation,
  useDeleteShipmentMutation,
  useGetAdminReceiptsQuery,
  useGetAdminReceiptQuery,
  useGetReceiptLookupsQuery,
  useGetReceiptVariantsQuery,
  useCreateReceiptMutation,
  useUpdateReceiptMutation,
  useConfirmReceiptMutation,
  useCancelReceiptMutation,
} = adminApi;

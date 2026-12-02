import type { Category, FacetOption, FormatType } from './catalogue.types';
import type { AuthorRole, FileFormat } from './bookDetail.types';
import type { Address } from './account.types';
import type { OrderDetail, OrderStatus, PaymentMethod, PaymentStatus, ShipmentStatus } from './order.types';

// Mirrors the backend records in dto/admin/ (AdminBookDto, AdminCategoryDto, AdminAccountDto, AdminOrderDto,
// AdminMiscDto). Lists come back as Page<T> (catalogue.types), 20 rows a page, page numbers 0-based.

export type BookStatus = 'ACTIVE' | 'HIDDEN' | 'DISCONTINUED';
export type AccountStatus = 'ACTIVE' | 'DISABLED';
export type Role = 'CUSTOMER' | 'ADMIN';
export type PriceType = 'COVER_PRICE' | 'SALE_PRICE';
/** List filter on the delete rules: everything, what can be deleted, what is in use. */
export type Usage = '' | 'deletable' | 'in-use';

/** Every admin row says whether it can be deleted, and if not, why (e.g. "In 12 orders"). */
export interface Deletable {
  deletable: boolean;
  blockedReasons: string[];
}

// ==================== categories ====================

export interface AdminCategory extends Deletable {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  parentName: string | null;
  bookCount: number;
  childCount: number;
}

export interface CategoryInput {
  name: string;
  /** Empty: worked out from the name. */
  slug: string;
  parentId: number | null;
}

// ==================== products ====================

export interface AdminBookRow extends Deletable {
  id: number;
  title: string;
  slug: string;
  coverImageUrl: string | null;
  authors: string | null;
  categoryId: number;
  categoryName: string;
  formats: FormatType[];
  minPrice: number | null;
  maxPrice: number | null;
  /** Unreserved copies over the printed editions; null without any. */
  stock: number | null;
  status: BookStatus;
  orderCount: number;
  createdAt: string;
}

export interface AdminContributor {
  authorId: number;
  name: string;
  role: AuthorRole;
}

export interface AdminDigital {
  fileFormat: FileFormat;
  fileStorageKey: string;
  sampleFileKey: string | null;
  fileSizeBytes: number | null;
  drmProtected: boolean;
  allowDownload: boolean;
  royaltyPercentage: number | null;
}

export interface AdminVariant extends Deletable {
  id: number;
  formatType: FormatType;
  sku: string;
  isbn: string | null;
  publisherId: number | null;
  publisherName: string | null;
  coverPrice: number;
  salePrice: number;
  publicationYear: number | null;
  pageCount: number | null;
  weightGrams: number | null;
  status: BookStatus;
  /** Printed editions only (null for digital). available = stock - reserved. */
  stock: number | null;
  reserved: number | null;
  available: number | null;
  minStockThreshold: number | null;
  digital: AdminDigital | null;
  orderCount: number;
}

export interface PriceChange {
  variantId: number;
  sku: string;
  priceType: PriceType;
  oldPrice: number;
  newPrice: number;
  reason: string | null;
  changedBy: string | null;
  changedAt: string;
}

export interface AdminBookDetail extends Deletable {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  categoryId: number;
  coverImageUrl: string | null;
  language: string;
  status: BookStatus;
  createdAt: string;
  updatedAt: string;
  contributors: AdminContributor[];
  variants: AdminVariant[];
  priceHistory: PriceChange[];
  orderCount: number;
  /** e.g. "No edition is active, so the book is not shown in the store." */
  warnings: string[];
}

export interface BookInput {
  title: string;
  slug: string;
  description: string;
  categoryId: number | null;
  coverImageUrl: string;
  language: string;
  status: BookStatus;
  contributors: { authorId: number; role: AuthorRole }[];
}

export interface VariantInput {
  formatType: FormatType;
  sku: string;
  isbn: string;
  publisherId: number | null;
  coverPrice: number;
  salePrice: number;
  publicationYear: number | null;
  pageCount: number | null;
  weightGrams: number | null;
  status: BookStatus;
  digital: {
    fileFormat: FileFormat;
    fileStorageKey: string;
    sampleFileKey: string;
    fileSizeBytes: number | null;
    drmProtected: boolean;
    allowDownload: boolean;
    royaltyPercentage: number | null;
  } | null;
  priceChangeReason: string;
}

export interface AdminLookups {
  categories: Category[];
  publishers: FacetOption[];
  authors: FacetOption[];
}

/** Lists are "any of" (empty = all); sort = "title:asc,price:desc" (see features/admin/sorting.ts). */
export interface BookListQuery {
  q: string;
  categoryIds: number[];
  status: BookStatus[];
  format: FormatType[];
  usage: Usage;
  sort: string;
  /** 0-based. */
  page: number;
}

// ==================== accounts ====================

export interface AdminAccountRow extends Deletable {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  status: AccountStatus;
  orderCount: number;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminAccountDetail {
  account: AdminAccountRow;
  /** The signed-in admin's own account (cannot be disabled or deleted). */
  self: boolean;
  totalSpent: number;
  addresses: Address[];
  recentOrders: AdminOrderRow[];
}

export interface AccountUpdateInput {
  fullName: string;
  email: string;
  phone: string;
  status: AccountStatus;
}

export interface AccountListQuery {
  q: string;
  role: Role[];
  status: AccountStatus[];
  usage: Usage;
  sort: string;
  page: number;
}

// ==================== orders ====================

export interface AdminOrderRow {
  orderCode: string;
  createdAt: string;
  status: OrderStatus;
  customerId: number;
  customerName: string;
  customerEmail: string;
  itemCount: number;
  totalQuantity: number;
  total: number;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus | null;
}

export interface AdminOrderDetail {
  order: OrderDetail;
  customer: { id: number; fullName: string; email: string; phone: string | null; status: AccountStatus };
}

export interface OrderListQuery {
  q: string;
  status: OrderStatus[];
  paymentMethod: PaymentMethod[];
  paymentStatus: PaymentStatus[];
  /** yyyy-MM-dd, inclusive. */
  from: string;
  to: string;
  /** Default (empty): newest purchase first. */
  sort: string;
  page: number;
}

// ==================== dashboard ====================

export interface LowStockItem {
  bookId: number;
  title: string;
  variantId: number;
  sku: string;
  formatType: FormatType;
  available: number;
  minStockThreshold: number;
}

export interface AdminDashboard {
  revenueThisMonth: number;
  ordersToday: number;
  pendingOrders: number;
  customers: number;
  lowStockCount: number;
  ordersByStatus: Record<OrderStatus, number>;
  recentOrders: AdminOrderRow[];
  lowStock: LowStockItem[];
}

// ==================== statistics ====================

/** Width of one point of the time series, picked by the server from the length of the period. */
export type StatsBucket = 'HOUR' | 'DAY' | 'WEEK' | 'MONTH';

export interface StatsSummary {
  /** Payments received in the period, cancelled orders excluded. */
  revenue: number;
  /** Item sales minus purchase cost of the paid orders (before vouchers). */
  grossProfit: number;
  orders: number;
  completedOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  booksSold: number;
  newCustomers: number;
}

export interface StatsPoint {
  /** yyyy-MM-dd (the Monday for WEEK, the 1st for MONTH) or yyyy-MM-ddTHH:00 for HOUR. */
  at: string;
  revenue: number;
  profit: number;
  orders: number;
}

export interface AdminStats {
  from: string;
  to: string;
  bucket: StatsBucket;
  summary: StatsSummary;
  /** The period of equal length right before this one. */
  previous: StatsSummary;
  series: StatsPoint[];
  ordersByStatus: Record<OrderStatus, number>;
  paymentMethods: { method: PaymentMethod; amount: number; orders: number }[];
  topBooks: { bookId: number; title: string; quantity: number; amount: number }[];
  byCategory: { categoryId: number; name: string; quantity: number; amount: number }[];
  byFormat: { format: FormatType; quantity: number; amount: number }[];
  topProvinces: { province: string; orders: number; total: number }[];
}

export interface StatsQuery {
  /** yyyy-MM-dd, both ends inclusive, at most 366 days. */
  from: string;
  to: string;
}

// ==================== suppliers ====================
// Mirrors dto/admin/AdminSupplierDto. A supplier with stock receipts cannot be deleted, only set to inactive.

export type SupplierType = 'PUBLISHER' | 'DISTRIBUTOR' | 'WHOLESALER';
export type SupplierStatus = 'ACTIVE' | 'INACTIVE';

export interface AdminSupplier {
  id: number;
  name: string;
  type: SupplierType;
  taxCode: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  status: SupplierStatus;
  /** Stock receipts of any status. */
  receiptCount: number;
  /** Of those, the drafts: they cannot be confirmed while the supplier is inactive. */
  draftCount: number;
  lastReceiptAt: string | null;
  createdAt: string;
  deletable: boolean;
  blockedReasons: string[];
}

export interface SupplierInput {
  name: string;
  type: SupplierType;
  taxCode: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  status: SupplierStatus;
}

export interface SupplierListQuery {
  q: string;
  type: SupplierType[];
  status: SupplierStatus[];
  usage: Usage;
  sort: string;
  page: number;
}

// ==================== stock receipts ====================
// Mirrors dto/admin/AdminStockReceiptDto. Only a DRAFT receipt can be changed; confirming it adds the copies to
// stock, after which the receipt is read only.

export type ReceiptStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
export type PurchaseType = 'OUTRIGHT' | 'CONSIGNMENT';
/** Which date the list's From / To range applies to. */
export type ReceiptDateField = 'created' | 'imported';

export interface Supplier {
  id: number;
  name: string;
  type: SupplierType;
  taxCode: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  status: SupplierStatus;
}

export interface ReceiptLookups {
  suppliers: Supplier[];
  /** Admins who have confirmed a receipt. */
  staff: { id: number; name: string }[];
}

/** A physical edition that can be added to a receipt, with what the supplier charged last time. */
export interface ReceiptVariant {
  id: number;
  title: string;
  sku: string;
  isbn: string | null;
  format: FormatType;
  coverImageUrl: string | null;
  coverPrice: number;
  stock: number;
  reserved: number;
  lastUnitCost: number | null;
  lastDiscount: number | null;
}

export interface StockReceiptRow {
  id: number;
  code: string;
  supplierId: number;
  supplierName: string;
  purchaseType: PurchaseType;
  status: ReceiptStatus;
  totalCost: number;
  lineCount: number;
  quantity: number;
  importedBy: string | null;
  importedAt: string | null;
  createdAt: string;
}

export interface StockReceiptItem {
  id: number;
  variantId: number;
  title: string;
  sku: string;
  format: FormatType;
  coverImageUrl: string | null;
  quantity: number;
  coverPrice: number;
  discountPercentage: number;
  unitCost: number;
  amount: number;
  currentStock: number;
  /** Stock right after this receipt was confirmed (null while it is a draft or cancelled). */
  balanceAfter: number | null;
}

export interface StockReceiptDetail {
  id: number;
  code: string;
  supplier: Supplier;
  purchaseType: PurchaseType;
  status: ReceiptStatus;
  totalCost: number;
  note: string | null;
  importedBy: string | null;
  importedAt: string | null;
  createdAt: string;
  /** Content hash: sent back when saving or confirming, so a draft changed meanwhile is not overwritten. */
  revision: string;
  items: StockReceiptItem[];
}

export interface ReceiptLineInput {
  variantId: number;
  quantity: number;
  coverPrice: number;
  discountPercentage: number;
  /** null = cover price less the discount. */
  unitCost: number | null;
}

export interface ReceiptSaveInput {
  supplierId: number;
  purchaseType: PurchaseType;
  note: string;
  items: ReceiptLineInput[];
  /** A UUID that makes saving safe to retry: the same key never creates a second receipt. */
  requestKey: string;
  /** Of the draft being edited (omitted when creating). */
  revision?: string;
  /** Confirm (receive the stock) right after saving. */
  confirm: boolean;
}

/** Lists are "any of" (empty = all); sort = "created:desc,total:asc". */
export interface ReceiptListQuery {
  q: string;
  status: ReceiptStatus[];
  supplierId: number | null;
  type: PurchaseType | '';
  staffId: number | null;
  dateBy: ReceiptDateField;
  /** yyyy-MM-dd, inclusive. */
  from: string;
  to: string;
  sort: string;
  /** 0-based. */
  page: number;
}

// ==================== shipments ====================
// Mirrors dto/admin/AdminShipmentDto. A package goes forward only: PREPARING, SHIPPED (a carrier is required),
// DELIVERED. Only a package still being prepared can be deleted.

export interface AdminShipment {
  id: number;
  orderCode: string;
  orderStatus: OrderStatus;
  customerName: string;
  status: ShipmentStatus;
  carrier: string | null;
  trackingCode: string | null;
  itemCount: number;
  totalQuantity: number;
  province: string | null;
  createdAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  deletable: boolean;
}

export interface ShipmentItem {
  id: number;
  productTitle: string;
  sku: string;
  formatType: FormatType;
  quantity: number;
}

export interface AdminShipmentDetail {
  shipment: AdminShipment;
  customerEmail: string;
  recipientName: string | null;
  recipientPhone: string | null;
  address: string;
  items: ShipmentItem[];
}

export interface ShipmentListQuery {
  q: string;
  status: ShipmentStatus[];
  carrier: string;
  /** Default (empty): newest first. */
  sort: string;
  page: number;
}

export type ShipmentCounts = Record<ShipmentStatus | 'ALL', number>;

export interface ShipmentCreateInput {
  orderCode: string;
  itemIds: number[];
}

/** Blank clears the carrier / tracking code. */
export interface ShipmentUpdateInput {
  carrier: string;
  trackingCode: string;
}

export interface ShipmentStatusInput {
  status: ShipmentStatus;
  carrier?: string;
  trackingCode?: string;
}

/** Result of "Confirm all": what was confirmed, and the orders left pending with why. */
export interface ConfirmAllResult {
  confirmed: number;
  shipmentsCreated: number;
  skipped: { orderCode: string; reason: string }[];
}

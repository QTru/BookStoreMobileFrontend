import type {
  AccountStatus,
  BookStatus,
  PurchaseType,
  ReceiptStatus,
  Role,
  SupplierStatus,
  SupplierType,
  Usage,
} from '@/types/admin.types';
import type { ShipmentStatus } from '@/types/order.types';

export const BOOK_STATUS: Record<BookStatus, { label: string; badge: string }> = {
  ACTIVE: { label: 'Active', badge: 'bg-forest/10 text-forest' },
  HIDDEN: { label: 'Hidden', badge: 'bg-amber-100 text-amber-800' },
  DISCONTINUED: { label: 'Discontinued', badge: 'bg-charcoal/10 text-charcoal/70' },
};

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; badge: string }> = {
  ACTIVE: { label: 'Active', badge: 'bg-forest/10 text-forest' },
  DISABLED: { label: 'Disabled', badge: 'bg-red-100 text-red-700' },
};

export const ROLE: Record<Role, { label: string; badge: string }> = {
  CUSTOMER: { label: 'Customer', badge: 'bg-sky-100 text-sky-800' },
  ADMIN: { label: 'Admin', badge: 'bg-forest text-paper' },
};

/** The "can it be deleted" filter of every admin list. */
export const USAGE_OPTIONS: { value: Usage; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'deletable', label: 'Can be deleted' },
  { value: 'in-use', label: 'In use (cannot delete)' },
];

export const RECEIPT_STATUS: Record<ReceiptStatus, { label: string; badge: string }> = {
  DRAFT: { label: 'Draft', badge: 'bg-amber-100 text-amber-800' },
  CONFIRMED: { label: 'Confirmed', badge: 'bg-forest/10 text-forest' },
  CANCELLED: { label: 'Cancelled', badge: 'bg-charcoal/10 text-charcoal/70' },
};

export const SUPPLIER_TYPE: Record<SupplierType, string> = {
  PUBLISHER: 'Publisher',
  DISTRIBUTOR: 'Distributor',
  WHOLESALER: 'Wholesaler',
};

export const SUPPLIER_STATUS: Record<SupplierStatus, { label: string; badge: string }> = {
  ACTIVE: { label: 'Active', badge: 'bg-forest/10 text-forest' },
  INACTIVE: { label: 'Inactive', badge: 'bg-charcoal/10 text-charcoal/70' },
};

export const PURCHASE_TYPE: Record<PurchaseType, string> = {
  OUTRIGHT: 'Outright purchase',
  CONSIGNMENT: 'Consignment',
};

/** Package status: label and badge. */
export const SHIPMENT_BADGE: Record<ShipmentStatus, { label: string; badge: string }> = {
  PREPARING: { label: 'Preparing', badge: 'bg-amber-100 text-amber-800' },
  SHIPPED: { label: 'Shipped', badge: 'bg-indigo-100 text-indigo-800' },
  DELIVERED: { label: 'Delivered', badge: 'bg-forest/10 text-forest' },
};

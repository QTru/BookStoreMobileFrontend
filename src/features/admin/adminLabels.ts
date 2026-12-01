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
import type { BadgeTone } from '@/components/common/Badge/Badge';
import type { ShipmentStatus } from '@/types/order.types';

export const BOOK_STATUS: Record<BookStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', tone: 'green' },
  HIDDEN: { label: 'Hidden', tone: 'amber' },
  DISCONTINUED: { label: 'Discontinued', tone: 'neutral' },
};

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', tone: 'green' },
  DISABLED: { label: 'Disabled', tone: 'red' },
};

export const ROLE: Record<Role, { label: string; tone: BadgeTone }> = {
  CUSTOMER: { label: 'Customer', tone: 'neutral' },
  ADMIN: { label: 'Admin', tone: 'forest' },
};

/** The "can it be deleted" filter of every admin list. */
export const USAGE_OPTIONS: { value: Usage; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'deletable', label: 'Can be deleted' },
  { value: 'in-use', label: 'In use (cannot delete)' },
];

export const RECEIPT_STATUS: Record<ReceiptStatus, { label: string; tone: BadgeTone }> = {
  DRAFT: { label: 'Draft', tone: 'amber' },
  CONFIRMED: { label: 'Confirmed', tone: 'green' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
};

export const SUPPLIER_TYPE: Record<SupplierType, string> = {
  PUBLISHER: 'Publisher',
  DISTRIBUTOR: 'Distributor',
  WHOLESALER: 'Wholesaler',
};

export const SUPPLIER_STATUS: Record<SupplierStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', tone: 'green' },
  INACTIVE: { label: 'Inactive', tone: 'neutral' },
};

export const PURCHASE_TYPE: Record<PurchaseType, string> = {
  OUTRIGHT: 'Outright purchase',
  CONSIGNMENT: 'Consignment',
};

/** Package status: label and badge. */
export const SHIPMENT_BADGE: Record<ShipmentStatus, { label: string; tone: BadgeTone }> = {
  PREPARING: { label: 'Preparing', tone: 'amber' },
  SHIPPED: { label: 'Shipped', tone: 'neutral' },
  DELIVERED: { label: 'Delivered', tone: 'green' },
};

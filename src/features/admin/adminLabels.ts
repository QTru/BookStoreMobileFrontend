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

export const BOOK_STATUS: Record<BookStatus, { label: string; badge: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', badge: 'bg-forest/10 text-forest', tone: 'green' },
  HIDDEN: { label: 'Hidden', badge: 'bg-amber-100 text-amber-800', tone: 'amber' },
  DISCONTINUED: { label: 'Discontinued', badge: 'bg-charcoal/10 text-charcoal/70', tone: 'neutral' },
};

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; badge: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', badge: 'bg-forest/10 text-forest', tone: 'green' },
  DISABLED: { label: 'Disabled', badge: 'bg-red-100 text-red-700', tone: 'red' },
};

export const ROLE: Record<Role, { label: string; badge: string; tone: BadgeTone }> = {
  CUSTOMER: { label: 'Customer', badge: 'bg-sky-100 text-sky-800', tone: 'neutral' },
  ADMIN: { label: 'Admin', badge: 'bg-forest text-paper', tone: 'forest' },
};

/** The "can it be deleted" filter of every admin list. */
export const USAGE_OPTIONS: { value: Usage; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'deletable', label: 'Can be deleted' },
  { value: 'in-use', label: 'In use (cannot delete)' },
];

export const RECEIPT_STATUS: Record<ReceiptStatus, { label: string; badge: string; tone: BadgeTone }> = {
  DRAFT: { label: 'Draft', badge: 'bg-amber-100 text-amber-800', tone: 'amber' },
  CONFIRMED: { label: 'Confirmed', badge: 'bg-forest/10 text-forest', tone: 'green' },
  CANCELLED: { label: 'Cancelled', badge: 'bg-charcoal/10 text-charcoal/70', tone: 'neutral' },
};

export const SUPPLIER_TYPE: Record<SupplierType, string> = {
  PUBLISHER: 'Publisher',
  DISTRIBUTOR: 'Distributor',
  WHOLESALER: 'Wholesaler',
};

export const SUPPLIER_STATUS: Record<SupplierStatus, { label: string; badge: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', badge: 'bg-forest/10 text-forest', tone: 'green' },
  INACTIVE: { label: 'Inactive', badge: 'bg-charcoal/10 text-charcoal/70', tone: 'neutral' },
};

export const PURCHASE_TYPE: Record<PurchaseType, string> = {
  OUTRIGHT: 'Outright purchase',
  CONSIGNMENT: 'Consignment',
};

/** Package status: label and badge. */
export const SHIPMENT_BADGE: Record<ShipmentStatus, { label: string; badge: string; tone: BadgeTone }> = {
  PREPARING: { label: 'Preparing', badge: 'bg-amber-100 text-amber-800', tone: 'amber' },
  SHIPPED: { label: 'Shipped', badge: 'bg-indigo-100 text-indigo-800', tone: 'neutral' },
  DELIVERED: { label: 'Delivered', badge: 'bg-forest/10 text-forest', tone: 'green' },
};

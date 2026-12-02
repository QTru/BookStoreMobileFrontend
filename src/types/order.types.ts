import type { FormatType } from './catalogue.types';

// Mirrors the backend records in dto/order/ and enums in models/enums/.

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
export type ShipmentStatus = 'PREPARING' | 'SHIPPED' | 'DELIVERED';
export type PaymentMethod = 'COD' | 'BANK_TRANSFER' | 'E_WALLET' | 'CARD';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';
/** Where one order line stands: packages for print books, payment for digital ones. */
export type DeliveryState = 'PREPARING' | 'SHIPPED' | 'DELIVERED' | 'AWAITING_PAYMENT' | 'CANCELLED';

export interface OrderItemPreview {
  title: string;
  coverImageUrl: string | null;
  formatType: FormatType;
  quantity: number;
}

export interface OrderSummary {
  orderCode: string;
  status: OrderStatus;
  createdAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  total: number;
  /** Order lines. */
  itemCount: number;
  /** Lines delivered so far (a package arrived, or a digital line was paid). */
  deliveredCount: number;
  /** Books over all lines. */
  totalQuantity: number;
  previews: OrderItemPreview[];
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus | null;
}

export interface OrderShipment {
  id: number;
  carrier: string | null;
  trackingCode: string | null;
  status: ShipmentStatus;
  shippedAt: string | null;
  deliveredAt: string | null;
  itemIds: number[];
}

export interface OrderLine {
  id: number;
  productTitle: string;
  sku: string;
  formatType: FormatType;
  quantity: number;
  unitPrice: number;
  amount: number;
  slug: string;
  coverImageUrl: string | null;
  deliveryState: DeliveryState;
  deliveredAt: string | null;
  shipmentId: number | null;
}

export interface OrderDetail {
  orderCode: string;
  status: OrderStatus;
  createdAt: string;
  confirmedAt: string | null;
  /** Earliest package hand-over to the carrier. */
  shippedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  itemCount: number;
  deliveredCount: number;
  totalQuantity: number;
  subtotal: number;
  voucherDiscount: number;
  shippingFee: number;
  total: number;
  /** Null for digital-only orders. */
  shippingAddress: {
    name: string;
    phone: string;
    province: string;
    district: string | null;
    ward: string;
    addressLine: string;
  } | null;
  note: string | null;
  payment: { method: PaymentMethod; provider: string | null; status: PaymentStatus; paidAt: string | null } | null;
  /** Paid online and not paid yet: when the order is cancelled automatically if still unpaid. */
  paymentDueAt: string | null;
  shipments: OrderShipment[];
  items: OrderLine[];
}

/** Order count per status, plus ALL. */
export type OrderCounts = Record<OrderStatus | 'ALL', number>;

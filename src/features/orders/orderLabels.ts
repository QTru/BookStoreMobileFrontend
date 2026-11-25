import { colors } from '@/styles/colors';
import type { DeliveryState, OrderStatus, PaymentMethod, PaymentStatus, ShipmentStatus } from '@/types/order.types';

export const ORDER_STATUS: Record<OrderStatus, { label: string; badge: string; bg: string; fg: string }> = {
  PENDING: { label: 'Awaiting confirmation', badge: 'bg-amber-100 text-amber-800', bg: '#fef3c7', fg: '#92400e' },
  CONFIRMED: { label: 'Confirmed', badge: 'bg-sky-100 text-sky-800', bg: '#e0f2fe', fg: '#075985' },
  PROCESSING: { label: 'Processing', badge: 'bg-sky-100 text-sky-800', bg: '#e0f2fe', fg: '#075985' },
  SHIPPING: { label: 'Shipping', badge: 'bg-indigo-100 text-indigo-800', bg: '#e0e7ff', fg: '#3730a3' },
  COMPLETED: { label: 'Completed', badge: 'bg-forest/10 text-forest', bg: colors.forest10, fg: colors.forest },
  CANCELLED: { label: 'Cancelled', badge: 'bg-charcoal/10 text-charcoal/70', bg: colors.charcoal10, fg: colors.charcoal70 },
};

/** An order in one of these states no longer changes, so the detail screen stops polling. */
export const isFinalOrderStatus = (status: OrderStatus) => status === 'COMPLETED' || status === 'CANCELLED';

/** Filter tabs on the orders page; "processing" covers both CONFIRMED and PROCESSING. */
export const ORDER_TABS: { key: string; label: string; statuses: OrderStatus[] }[] = [
  { key: 'all', label: 'All', statuses: [] },
  { key: 'pending', label: 'To confirm', statuses: ['PENDING'] },
  { key: 'processing', label: 'Processing', statuses: ['CONFIRMED', 'PROCESSING'] },
  { key: 'shipping', label: 'Shipping', statuses: ['SHIPPING'] },
  { key: 'completed', label: 'Completed', statuses: ['COMPLETED'] },
  { key: 'cancelled', label: 'Cancelled', statuses: ['CANCELLED'] },
];

export const DELIVERY_STATE: Record<DeliveryState, { label: string; color: string }> = {
  PREPARING: { label: 'Preparing', color: '#b45309' },
  SHIPPED: { label: 'On the way', color: '#4338ca' },
  DELIVERED: { label: 'Delivered', color: colors.forest },
  AWAITING_PAYMENT: { label: 'Available after payment', color: '#b45309' },
  CANCELLED: { label: 'Cancelled', color: colors.charcoal50 },
};

export const SHIPMENT_STATUS: Record<ShipmentStatus, string> = {
  PREPARING: 'Preparing',
  SHIPPED: 'On the way',
  DELIVERED: 'Delivered',
};

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  COD: 'Cash on delivery',
  BANK_TRANSFER: 'Bank transfer',
  E_WALLET: 'E-wallet',
  CARD: 'Card',
};

export const PAYMENT_STATUS: Record<PaymentStatus, string> = {
  PENDING: 'Not paid yet',
  PAID: 'Paid',
  FAILED: 'Payment failed',
  CANCELLED: 'Payment cancelled',
};

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** "24 Nov 2026" */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
/** "24 Nov 2026, 14:05" */
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));

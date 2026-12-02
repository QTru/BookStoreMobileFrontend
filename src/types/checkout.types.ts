import type { FormatType } from './catalogue.types';
import type { CartResponse } from './cart.types';
import type { PaymentMethod } from './order.types';

// Mirrors the backend records in dto/checkout/.

export interface CheckoutLine {
  variantId: number;
  slug: string;
  title: string;
  formatType: FormatType;
  coverUrl: string | null;
  quantity: number;
  unitPrice: number;
  amount: number;
  digital: boolean;
}

/** The saved cart priced as an order, as the server works it out (the page shows these amounts as they are). */
export interface CheckoutQuote {
  /** Lines that will be ordered; sold-out ones stay in the cart (soldOutCount). */
  lines: CheckoutLine[];
  soldOutCount: number;
  subtotal: number;
  voucherCode: string | null;
  /** 0 when the cart's voucher does not apply; voucherReason then says why. */
  voucherDiscount: number;
  voucherReason: string | null;
  shippingFee: number;
  freeShippingFrom: number;
  /** How much more (after the voucher) ships for free; 0 when it already does. */
  freeShippingRemaining: number;
  total: number;
  /** A physical book is ordered. */
  requiresAddress: boolean;
  /** No cash on delivery for e-books / audiobooks only. */
  paymentMethods: PaymentMethod[];
  notices: string[];
}

/** A delivery address for this order only (not saved in the address book). */
export interface ShippingAddressInput {
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  addressLine: string;
}

export interface PlaceOrderInput {
  addressId?: number;
  address?: ShippingAddressInput;
  paymentMethod: PaymentMethod;
  note?: string;
  /** The total the customer saw: a different total on the server gives 409 with the new quote. */
  expectedTotal: number;
}

export interface PlaceOrderResult {
  orderCode: string;
  paymentMethod: PaymentMethod;
  /** Online methods: the customer goes on to the (simulated) payment page. */
  requiresPayment: boolean;
  /** The cart after the order (sold-out lines stay). */
  cart: CartResponse;
}

/** Body of the 409 answer to placing an order. */
export interface CheckoutConflict {
  detail: string;
  quote: CheckoutQuote;
}

export type PaymentOutcome = 'SUCCESS' | 'FAILURE';

/**
 * One line of the guest cart. Only identifiers and the quantity are kept: price, stock, title
 * and cover always come fresh from the API (GET /api/catalogue/books/{slug}).
 */
export interface CartLine {
  variantId: number;
  /** The book's slug, used to load its details (one request per book, cached). */
  slug: string;
  quantity: number;
  /** Epoch ms; keeps lines in the order they were added. */
  addedAt: number;
}

/** A signed-in customer's cart as the server returns it (Redis). Lines have the same shape as CartLine. */
export interface CartResponse {
  lines: CartLine[];
  voucherCode: string | null;
  /** What the server changed while checking the cart (owned e-books removed, quantities lowered...). */
  notices: string[];
}

/** After logging in: combine both carts, keep this browser's (LOCAL) or the saved one (SERVER). */
export type MergeStrategy = 'MERGE' | 'LOCAL' | 'SERVER';

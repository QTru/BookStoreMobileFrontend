import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartLine, MergeStrategy } from '@/types/cart.types';

// The reducer does not know stock levels: callers pass `max` (see cartRules.maxQuantity).
// max 0 means sold out: nothing can be added, and an existing line keeps its quantity until removed.
//
// One place owns the cart at a time: device storage (AsyncStorage) for guests, the server (Redis) once signed in.
// Signed in, these reducers update the screen at once and cartSync.ts sends the same change to the
// server, whose answer (cartLoaded) then replaces the lines.

export interface CartSnapshot {
  lines: CartLine[];
  /** Applied voucher (one per order). Kept even when the cart no longer qualifies; the page shows why. */
  voucherCode: string | null;
}

export interface CartState extends CartSnapshot {
  /** 'loading' while the signed-in cart is fetched or merged (the page shows a skeleton). */
  status: 'ready' | 'loading';
  /** Set after logging in when this browser's guest cart and the saved cart differ: the customer chooses. */
  mergePrompt: { guest: CartSnapshot; server: CartSnapshot } | null;
}

const initialState: CartState = { lines: [], voucherCode: null, status: 'ready', mergePrompt: null };

const clamp = (quantity: number, max: number) => Math.min(Math.max(quantity, 0), max);

const findIndex = (state: CartState, variantId: number) => state.lines.findIndex((l) => l.variantId === variantId);

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    /** Adds copies, merging with an existing line of the same edition; never exceeds max. */
    addItem(state, action: PayloadAction<{ variantId: number; slug: string; quantity: number; max: number }>) {
      const { variantId, slug, quantity, max } = action.payload;
      if (max <= 0) return;
      const line = state.lines.find((l) => l.variantId === variantId);
      if (line) {
        line.quantity = clamp(line.quantity + quantity, max);
      } else if (quantity > 0) {
        state.lines.push({ variantId, slug, quantity: clamp(quantity, max), addedAt: Date.now() });
      }
    },

    /** Sets the quantity (clamped to max); 0 or less removes the line. */
    setQuantity(state, action: PayloadAction<{ variantId: number; quantity: number; max: number }>) {
      const { variantId, quantity, max } = action.payload;
      const index = findIndex(state, variantId);
      if (index === -1) return;
      if (quantity <= 0) state.lines.splice(index, 1);
      else if (max > 0) state.lines[index].quantity = clamp(quantity, max);
    },

    /** Swaps a line to another edition of the same book; merges if that edition is already in the cart. */
    changeVariant(state, action: PayloadAction<{ fromId: number; toId: number; max: number }>) {
      const { fromId, toId, max } = action.payload;
      if (fromId === toId || max <= 0) return;
      const fromIndex = findIndex(state, fromId);
      if (fromIndex === -1) return;
      const from = state.lines[fromIndex];
      const existing = state.lines.find((l) => l.variantId === toId);
      if (existing) {
        existing.quantity = clamp(existing.quantity + from.quantity, max);
        state.lines.splice(fromIndex, 1);
      } else {
        from.variantId = toId;
        from.quantity = clamp(from.quantity, max);
      }
    },

    removeItem(state, action: PayloadAction<number>) {
      const index = findIndex(state, action.payload);
      if (index !== -1) state.lines.splice(index, 1);
    },

    /** Undo of a removal: puts the line back where it was. */
    restoreItem(state, action: PayloadAction<{ line: CartLine; index: number }>) {
      const { line, index } = action.payload;
      if (findIndex(state, line.variantId) !== -1) return;
      state.lines.splice(Math.min(index, state.lines.length), 0, line);
    },

    clearCart(state) {
      state.lines = [];
      state.voucherCode = null;
    },

    /** Undo of clearCart: lines and voucher together. */
    restoreCart(state, action: PayloadAction<CartSnapshot>) {
      state.lines = action.payload.lines;
      state.voucherCode = action.payload.voucherCode;
    },

    applyVoucher(state, action: PayloadAction<string>) {
      state.voucherCode = action.payload.trim().toUpperCase();
    },

    removeVoucher(state) {
      state.voucherCode = null;
    },

    /** Replaces everything, e.g. when another tab changed the saved cart. */
    replaceCart(state, action: PayloadAction<CartLine[]>) {
      state.lines = action.payload;
    },

    /** The signed-in cart is being fetched or merged. */
    cartLoading(state) {
      state.status = 'loading';
    },

    /** The cart as the server has it (signed in). */
    cartLoaded(state, action: PayloadAction<CartSnapshot>) {
      state.lines = action.payload.lines.map(({ variantId, slug, quantity, addedAt }) => ({
        variantId,
        slug,
        quantity,
        addedAt,
      }));
      state.voucherCode = action.payload.voucherCode;
      state.status = 'ready';
    },

    mergePromptOpened(state, action: PayloadAction<{ guest: CartSnapshot; server: CartSnapshot }>) {
      state.mergePrompt = action.payload;
    },

    /** The customer's answer to the merge prompt; cartSync.ts sends it to the server. */
    mergeChosen: {
      reducer(state) {
        state.status = 'loading';
      },
      prepare: (strategy: MergeStrategy) => ({ payload: strategy }),
    },

    mergePromptClosed(state) {
      state.mergePrompt = null;
    },

    /** Logged out: this browser starts again with an empty guest cart (the saved one stays on the server). */
    cartReset() {
      return initialState;
    },
  },
});

export const {
  addItem,
  setQuantity,
  changeVariant,
  removeItem,
  restoreItem,
  clearCart,
  restoreCart,
  replaceCart,
  applyVoucher,
  removeVoucher,
  cartLoading,
  cartLoaded,
  mergePromptOpened,
  mergeChosen,
  mergePromptClosed,
  cartReset,
} = cartSlice.actions;
export const cartReducer = cartSlice.reducer;

type WithCart = { cart: CartState };

export const selectCartLines = (state: WithCart) => state.cart.lines;
export const selectVoucherCode = (state: WithCart) => state.cart.voucherCode;
export const selectCartStatus = (state: WithCart) => state.cart.status;
export const selectMergePrompt = (state: WithCart) => state.cart.mergePrompt;
/** Total copies, shown on the header badge. */
export const selectCartCount = (state: WithCart) => state.cart.lines.reduce((sum, l) => sum + l.quantity, 0);
export const selectLineByVariant = (variantId: number) => (state: WithCart) =>
  state.cart.lines.find((l) => l.variantId === variantId);

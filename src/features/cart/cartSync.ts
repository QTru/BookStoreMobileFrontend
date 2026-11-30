import { AppState } from 'react-native';
import { createAction, createListenerMiddleware, isAnyOf, type UnknownAction } from '@reduxjs/toolkit';
import type { AppDispatch, RootState } from '@/store';
import type { CartResponse, MergeStrategy } from '@/types/cart.types';
import { loggedIn, logout } from '@/features/auth/authSlice';
import { showToast } from '@/store/slices/toastSlice';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import {
  addItem,
  applyVoucher,
  cartLoaded,
  cartLoading,
  cartReset,
  changeVariant,
  clearCart,
  mergeChosen,
  mergePromptClosed,
  mergePromptOpened,
  removeItem,
  removeVoucher,
  restoreCart,
  restoreItem,
  setQuantity,
  type CartSnapshot,
} from './cartSlice';
import { loadCart, loadVoucher, saveCart, saveVoucher } from './cartStorage';
import { cartApi } from './services/cartApi';
import { trackGuestCart } from '@/features/tracking';

/**
 * Keeps the signed-in cart on the server (Redis), the single place it lives while signed in:
 * - each cart action is applied to Redux at once (the reducers) and sent to the server here; requests
 *   go one at a time, and the server's answer replaces the lines (it may have capped a quantity...);
 * - logging in hands this device's guest cart to the account: sent up as is when the saved cart is
 *   empty, otherwise the customer chooses (merge / this browser's / the saved one);
 * - logging out empties the cart in this browser; it stays saved on the server for next time;
 * - coming back to the window reloads the cart (another tab or device may have changed it).
 */
export const cartSyncMiddleware = createListenerMiddleware();
const listen = cartSyncMiddleware.startListening.withTypes<RootState, AppDispatch>();

/** Dispatched at start-up when a session was restored: loads the account's cart. */
export const accountCartRequested = createAction('cart/accountCartRequested');

type Api = { dispatch: AppDispatch; getState: () => RootState };

// ==================== server calls ====================

/** What dispatching a cartApi endpoint returns (query or mutation). */
interface Request {
  unwrap: () => Promise<CartResponse>;
  reset?: () => void;
  unsubscribe?: () => void;
}

/** Waits for a dispatched cart request; frees its cache entry. Throws the QueryError on failure. */
async function settle(request: Request): Promise<CartResponse> {
  try {
    return await request.unwrap();
  } finally {
    request.reset?.();
    request.unsubscribe?.();
  }
}

const fetchCart = (api: Api) =>
  settle(api.dispatch(cartApi.endpoints.getCart.initiate(api.getState().auth.user?.id ?? 0, { forceRefetch: true })));

const errorOf = (error: unknown): QueryError =>
  toQueryError(error as never) ?? { status: 0, message: 'Something went wrong. Please try again.' };

// At most 3 toasts show at once (toastSlice): past that, the last one sums up the rest.
const MAX_NOTICE_TOASTS = 3;

export function showNotices(dispatch: AppDispatch, notices: string[]) {
  const shown =
    notices.length > MAX_NOTICE_TOASTS
      ? [...notices.slice(0, MAX_NOTICE_TOASTS - 1), `${notices.slice(MAX_NOTICE_TOASTS - 1).join('. ')}.`]
      : notices;
  for (const message of shown) dispatch(showToast({ tone: 'warning', message }));
}

function apply(api: Api, cart: CartResponse) {
  api.dispatch(cartLoaded(cart));
  showNotices(api.dispatch, cart.notices);
}

// Requests are sent one after another, in the order the customer made the changes.
let queue: Promise<void> = Promise.resolve();
let pending = 0;

function enqueue(api: Api, request: () => Promise<CartResponse>) {
  const token = api.getState().auth.token;
  pending++;
  queue = queue.then(async () => {
    try {
      const cart = await request();
      if (api.getState().auth.token !== token) return; // logged out meanwhile
      // Only the last answer replaces the lines: earlier ones would undo changes still on their way.
      if (pending === 1) apply(api, cart);
      else showNotices(api.dispatch, cart.notices);
    } catch (error) {
      if (api.getState().auth.token !== token) return; // 401: already logged out
      api.dispatch(showToast({ tone: 'warning', message: errorOf(error).message }));
      // Undo the change on screen: take the cart as the server has it.
      if (pending === 1) await refresh(api);
    } finally {
      pending--;
    }
  });
}

async function refresh(api: Api) {
  const token = api.getState().auth.token;
  try {
    const cart = await fetchCart(api);
    if (api.getState().auth.token === token) apply(api, cart);
  } catch {
    // The next change or focus tries again.
  }
}

/** Server call for a cart action (sent later, in turn). Reads the cart after the reducer ran (for Undo). */
function requestFor(
  action: UnknownAction,
  state: RootState,
  dispatch: AppDispatch,
): (() => Promise<CartResponse>) | null {
  const e = cartApi.endpoints;
  if (addItem.match(action)) {
    const { variantId, quantity } = action.payload;
    return quantity > 0 ? () => settle(dispatch(e.addCartLine.initiate({ variantId, quantity }))) : null;
  }
  if (setQuantity.match(action)) {
    const { variantId, quantity } = action.payload;
    return quantity <= 0
      ? () => settle(dispatch(e.removeCartLine.initiate(variantId)))
      : () => settle(dispatch(e.setCartLineQuantity.initiate({ variantId, quantity })));
  }
  if (changeVariant.match(action)) {
    const { fromId, toId } = action.payload;
    return () => settle(dispatch(e.changeCartLineVariant.initiate({ fromId, toId })));
  }
  if (removeItem.match(action)) {
    const variantId = action.payload;
    return () => settle(dispatch(e.removeCartLine.initiate(variantId)));
  }
  if (restoreItem.match(action) || restoreCart.match(action)) {
    const body = { lines: state.cart.lines.map(toInput), voucherCode: state.cart.voucherCode };
    return () => settle(dispatch(e.replaceCart.initiate(body)));
  }
  if (clearCart.match(action)) return () => settle(dispatch(e.clearServerCart.initiate()));
  if (applyVoucher.match(action) && state.cart.voucherCode) {
    const code = state.cart.voucherCode;
    return () => settle(dispatch(e.applyCartVoucher.initiate(code)));
  }
  if (removeVoucher.match(action)) return () => settle(dispatch(e.removeCartVoucher.initiate()));
  return null;
}

const toInput = ({ variantId, quantity, addedAt }: CartSnapshot['lines'][number]) => ({ variantId, quantity, addedAt });

// ==================== logging in ====================

const sameLines = (a: CartSnapshot['lines'], b: CartSnapshot['lines']) =>
  a.length === b.length && a.every((l) => b.some((m) => m.variantId === l.variantId && m.quantity === l.quantity));

/**
 * The guest cart of this device moves to the account. It is taken out of device storage first, so a
 * second tab that sees the login does not hand it over twice; on failure it is put back (and handed
 * over at the next start-up).
 */
async function adoptGuestCart(api: Api) {
  const guest: CartSnapshot = { lines: await loadCart(), voucherCode: await loadVoucher() };
  await saveCart([]);
  await saveVoucher(null);
  api.dispatch(cartLoading());
  try {
    const server = await fetchCart(api);
    if (guest.lines.length === 0) return apply(api, server);
    if (server.lines.length === 0) return await merge(api, guest, 'LOCAL');
    if (sameLines(guest.lines, server.lines)) {
      return await merge(api, guest, server.voucherCode || !guest.voucherCode ? 'SERVER' : 'LOCAL');
    }
    api.dispatch(mergePromptOpened({ guest, server: { lines: server.lines, voucherCode: server.voucherCode } }));
  } catch (error) {
    keepGuestCart(api, guest, error);
  }
}

async function merge(api: Api, guest: CartSnapshot, strategy: MergeStrategy) {
  const cart = await settle(
    api.dispatch(
      cartApi.endpoints.mergeCart.initiate({
        lines: guest.lines.map(toInput),
        voucherCode: guest.voucherCode,
        strategy,
      }),
    ),
  );
  apply(api, cart);
}

/** The account's cart could not be reached: show the guest cart and keep it for the next attempt. */
function keepGuestCart(api: Api, guest: CartSnapshot, error: unknown) {
  if (!api.getState().auth.token) return;
  saveCart(guest.lines);
  saveVoucher(guest.voucherCode);
  api.dispatch(cartLoaded(guest));
  api.dispatch(
    showToast({
      tone: 'warning',
      message: `Your saved cart could not be loaded (${errorOf(error).message}). Restart the app to try again.`,
    }),
  );
}

// ==================== listeners ====================

listen({
  matcher: isAnyOf(
    addItem,
    setQuantity,
    changeVariant,
    removeItem,
    restoreItem,
    clearCart,
    restoreCart,
    applyVoucher,
    removeVoucher,
  ),
  effect: (action, api) => {
    const state = api.getState();
    if (!state.auth.token || state.cart.status === 'loading') return;
    const request = requestFor(action, state, api.dispatch);
    if (request) enqueue(api, request);
  },
});

// A guest's cart exists only on this device, so the app reports its adds and removals for the behaviour log
// (a signed-in cart is recorded by the backend).
listen({
  matcher: isAnyOf(addItem, setQuantity, removeItem),
  effect: (action, api) => {
    if (api.getState().auth.token) return;
    if (addItem.match(action)) {
      const { variantId, slug, quantity, max } = action.payload;
      if (quantity > 0 && max > 0) trackGuestCart('CART_ADD', variantId, slug, quantity);
      return;
    }
    const removed = removeItem.match(action)
      ? action.payload
      : setQuantity.match(action) && action.payload.quantity <= 0
        ? action.payload.variantId
        : null;
    const line = removed === null ? undefined : api.getOriginalState().cart.lines.find((l) => l.variantId === removed);
    if (removed !== null && line) trackGuestCart('CART_REMOVE', removed, line.slug);
  },
});

// A new session (login, register, or a login in another tab). Token renewals keep the cart as is.
listen({
  actionCreator: loggedIn,
  effect: async (_action, api) => {
    if (api.getOriginalState().auth.token !== null) return;
    await adoptGuestCart(api);
  },
});

listen({
  actionCreator: accountCartRequested,
  effect: async (_action, api) => {
    if (api.getState().auth.token) await adoptGuestCart(api);
  },
});

listen({
  actionCreator: mergeChosen,
  effect: async (action, api) => {
    const prompt = api.getState().cart.mergePrompt;
    if (!prompt) return;
    api.dispatch(mergePromptClosed());
    try {
      await merge(api, prompt.guest, action.payload);
    } catch (error) {
      keepGuestCart(api, prompt.guest, error);
    }
  },
});

listen({
  actionCreator: logout,
  effect: async (_action, api) => {
    api.dispatch(cartReset());
    await saveCart([]);
    await saveVoucher(null);
  },
});

/** Reload the signed-in cart when the customer comes back to the app. */
export function refreshCartOnFocus(api: Api) {
  AppState.addEventListener('change', (status) => {
    if (status !== 'active') return;
    const { auth, cart } = api.getState();
    if (auth.token && cart.status === 'ready' && !cart.mergePrompt && pending === 0) void refresh(api);
  });
}

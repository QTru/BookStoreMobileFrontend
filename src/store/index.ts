import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { baseApi } from '@/services/baseApi';
import { applyVoucher, cartReducer, replaceCart, type CartState } from '@/features/cart/cartSlice';
import { cartSyncMiddleware, refreshCartOnFocus } from '@/features/cart/cartSync';
import { loadCart, loadVoucher, saveCart, saveVoucher } from '@/features/cart/cartStorage';
import { authReducer, loggedIn } from '@/features/auth/authSlice';
import { loadAuth, saveAuth } from '@/features/auth/authStorage';
import { configureTracker } from '@/features/tracking';
import { toastReducer } from './slices/toastSlice';

// Storage on a phone is asynchronous, so the store starts empty and hydrateStore() fills it in
// (the root layout keeps the splash screen up until that is done).
const initialCart: CartState = { lines: [], voucherCode: null, status: 'ready', mergePrompt: null };

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    cart: cartReducer,
    toast: toastReducer,
    auth: authReducer,
  },
  preloadedState: { cart: initialCart },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(cartSyncMiddleware.middleware).concat(baseApi.middleware),
});

// Enables refetchOnFocus / refetchOnReconnect. "Focus" means the app coming to the foreground; "online" comes from
// NetInfo, so polling pauses (hooks/usePolling) while the phone has no connection and refetches when it returns.
setupListeners(store.dispatch, (_dispatch, { onFocus, onFocusLost, onOnline, onOffline }) => {
  const subscription = AppState.addEventListener('change', (status) => {
    if (status === 'active') onFocus();
    else onFocusLost();
  });
  // isInternetReachable is null until it has been checked: treat "unknown" as online.
  const unsubscribeNet = NetInfo.addEventListener((state) => {
    if (state.isConnected === false || state.isInternetReachable === false) onOffline();
    else onOnline();
  });
  return () => {
    subscription.remove();
    unsubscribeNet();
  };
});

// The behaviour tracker sends the token of whoever is signed in; admins are not tracked.
configureTracker(() => {
  const { token, user } = store.getState().auth;
  return { token, isAdmin: user?.role === 'ADMIN' };
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

let hydration: Promise<void> | null = null;

/**
 * Restores the saved session and guest cart, then starts saving changes. Safe to call twice (one run).
 * A restored session goes through the same path as a login, which loads the account's cart.
 */
export function hydrateStore(): Promise<void> {
  hydration ??= (async () => {
    const auth = await loadAuth();
    if (auth.token && auth.expiresAt && auth.user) {
      store.dispatch(loggedIn({ token: auth.token, expiresAt: auth.expiresAt, user: auth.user, remember: true }));
    } else {
      store.dispatch(replaceCart(await loadCart()));
      const voucher = await loadVoucher();
      if (voucher) store.dispatch(applyVoucher(voucher));
    }

    // Save the guest cart whenever it changes (Immer gives a new array only on change). Signed in, the
    // cart lives on the server (features/cart/cartSync.ts) and the device copy is left alone.
    let saved = store.getState().cart;
    let savedAuth = store.getState().auth;
    store.subscribe(() => {
      const { cart, auth } = store.getState();
      if (!auth.token && cart.lines !== saved.lines) void saveCart(cart.lines);
      if (!auth.token && cart.voucherCode !== saved.voucherCode) void saveVoucher(cart.voucherCode);
      if (auth !== savedAuth) void saveAuth(auth);
      saved = cart;
      savedAuth = auth;
    });
    refreshCartOnFocus(store);
  })();
  return hydration;
}

import { useCallback } from 'react';
import { router, usePathname } from 'expo-router';
import { useAppSelector } from '@/store/hooks';
import { selectIsLoggedIn } from '../authSlice';

/** "/login?redirect=/cart": the login screen sends the user back there afterwards. */
export const loginPath = (redirectTo: string) => `/login?redirect=${encodeURIComponent(redirectTo)}`;

/**
 * For buttons that need an account (Buy now, Checkout, Wishlist, Write a review):
 * `if (!requireAuth()) return;` sends guests to the login screen and returns false.
 * By default they come back to the current screen; pass another path (e.g. "/cart") to change that.
 */
export function useRequireAuth() {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  const pathname = usePathname();

  return useCallback(
    (redirectTo?: string) => {
      if (isLoggedIn) return true;
      router.push(loginPath(redirectTo ?? pathname) as never);
      return false;
    },
    [isLoggedIn, pathname],
  );
}

import type { ReactNode } from 'react';
import { Redirect, usePathname } from 'expo-router';
import { useAppSelector } from '@/store/hooks';
import { selectIsLoggedIn, selectLoggedOutByUser } from '@/features/auth/authSlice';
import { loginPath } from '@/features/auth/hooks/useRequireAuth';

/**
 * Wrap the content of a screen that needs an account (account, orders, wishlist, library, checkout, read):
 * `<Protected>...</Protected>`. Guests are redirected to /login?redirect=<this path>; right after pressing
 * "Log out" they go home instead of being asked to log in again.
 */
export default function Protected({ children }: { children: ReactNode }) {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  const loggedOutByUser = useAppSelector(selectLoggedOutByUser);
  const pathname = usePathname();

  if (!isLoggedIn && loggedOutByUser) return <Redirect href="/" />;
  if (!isLoggedIn) return <Redirect href={loginPath(pathname) as never} />;
  return children;
}

import type { ReactNode } from 'react';
import { Redirect, usePathname } from 'expo-router';
import { useAppSelector } from '@/store/hooks';
import { selectIsLoggedIn, selectLoggedOutByUser, selectUser } from '@/features/auth/authSlice';
import { loginPath } from '@/features/auth/hooks/useRequireAuth';

/**
 * The back office: admins only (mirrors the web AdminRoute). Guests go to /login?redirect=<this path> (home right after
 * pressing "Log out"); signed-in customers go home. The server checks the role on every /api/admin request anyway.
 * Used once, in src/app/admin/_layout.tsx.
 */
export default function AdminGuard({ children }: { children: ReactNode }) {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  const loggedOutByUser = useAppSelector(selectLoggedOutByUser);
  const user = useAppSelector(selectUser);
  const pathname = usePathname();

  if (!isLoggedIn && loggedOutByUser) return <Redirect href="/" />;
  if (!isLoggedIn) return <Redirect href={loginPath(pathname) as never} />;
  if (user?.role !== 'ADMIN') return <Redirect href="/" />;
  return children;
}

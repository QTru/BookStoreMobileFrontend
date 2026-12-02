import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BookOpen,
  PackageOpen,
  FolderTree,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  PackageCheck,
  Receipt,
  Store,
  Truck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import Toaster from '@/components/common/Toaster/Toaster';
import { useSessionRefresh } from '@/features/auth/hooks/useSessionRefresh';
import { logout, selectUser } from '@/features/auth/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { APP_NAME } from '@/utils/constants';

const NAV: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Library },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/accounts', label: 'Accounts', icon: Users },
  { to: '/admin/orders', label: 'Orders', icon: Receipt },
  { to: '/admin/shipments', label: 'Shipments', icon: PackageCheck },
  { to: '/admin/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/admin/stock-receipts', label: 'Stock receipts', icon: PackageOpen },
];

/**
 * Back office frame: a sidebar (a drawer on small screens) with the admin sections, a top bar with
 * "Back to store" (admins shop like customers) and the full width for tables.
 */
export default function AdminLayout() {
  useSessionRefresh();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  const location = useLocation();
  // The drawer is open on the page where it was opened: navigating closes it.
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === location.pathname;
  const setDrawerOpen = (open: boolean) => setDrawerPath(open ? location.pathname : null);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerPath(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <Link to="/admin" className="flex items-center gap-2 px-5 py-5 font-serif text-xl font-bold text-paper">
        <BookOpen className="text-accent" size={22} />
        {APP_NAME}
        <span className="rounded bg-accent px-1.5 py-0.5 font-sans text-[10px] font-bold uppercase">Admin</span>
      </Link>
      <ul className="flex-1 space-y-1 px-3">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-paper text-forest' : 'text-paper/80 hover:bg-paper/10 hover:text-paper'
                }`
              }
            >
              <Icon size={18} aria-hidden="true" /> {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="border-t border-paper/15 p-3">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-paper/80 hover:bg-paper/10 hover:text-paper"
        >
          <Store size={18} aria-hidden="true" /> Back to store
        </Link>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-paper lg:pl-60">
      {/* Sidebar: fixed on large screens, a drawer below. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 bg-forest lg:block">{sidebar}</aside>
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-charcoal/50"
          />
          <aside className="absolute inset-y-0 left-0 w-64 bg-forest shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute right-2 top-4 p-2 text-paper/80 hover:text-paper"
            >
              <X size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-charcoal/10 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          className="-ml-1 p-1.5 text-charcoal/70 hover:text-charcoal lg:hidden"
        >
          <Menu size={22} />
        </button>
        <p className="text-sm font-semibold text-charcoal/60">Back office</p>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <Link
            to="/"
            className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 font-semibold text-charcoal/70 hover:bg-charcoal/5 sm:flex"
          >
            <Store size={16} /> Store
          </Link>
          <span className="hidden max-w-48 truncate text-charcoal/60 md:inline" title={user?.email}>
            {user?.fullName}
          </span>
          <button
            type="button"
            onClick={() => dispatch(logout({ byUser: true }))}
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-semibold text-charcoal/70 hover:bg-charcoal/5"
          >
            <LogOut size={16} /> <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
      <Toaster />
    </div>
  );
}

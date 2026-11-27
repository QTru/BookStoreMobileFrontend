import { Pressable } from 'react-native';
import { Stack, router, usePathname } from 'expo-router';
import { ArrowLeft, Menu } from 'lucide-react-native';
import AdminGuard from '@/features/auth/components/AdminGuard/AdminGuard';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

/** Header titles by route name. A page can override its own with `<Stack.Screen options={{ title }} />`. */
const TITLES: Record<string, string> = {
  index: 'Dashboard',
  menu: 'Admin',
  'products/index': 'Products',
  'products/new': 'New product',
  'products/[id]': 'Edit product',
  categories: 'Categories',
  'accounts/index': 'Accounts',
  'accounts/[id]': 'Account',
  'orders/index': 'Orders',
  'orders/[code]': 'Order',
  'shipments/index': 'Shipments',
  suppliers: 'Suppliers',
  'stock-receipts/index': 'Stock receipts',
  'stock-receipts/new': 'New stock receipt',
  'stock-receipts/[id]/index': 'Stock receipt',
  'stock-receipts/[id]/edit': 'Edit stock receipt',
};

function MenuButton() {
  const pathname = usePathname();
  if (pathname === '/admin/menu') return null;
  return (
    <Pressable onPress={() => router.navigate('/admin/menu')} accessibilityRole="button" accessibilityLabel="Admin menu" hitSlop={10}>
      <Menu size={22} color={colors.charcoal} />
    </Pressable>
  );
}

/** Leaves the back office from its first screen: back to where the admin came from, or the store home. */
function LeaveButton() {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityRole="button"
      accessibilityLabel="Back to the store"
      hitSlop={10}
    >
      <ArrowLeft size={22} color={colors.charcoal} />
    </Pressable>
  );
}

/** The back office: a Stack with a header (title + back button + menu button), for admins only. */
export default function AdminLayout() {
  return (
    <AdminGuard>
      <Stack
        screenOptions={({ route }) => ({
          headerShown: true,
          title: TITLES[route.name] ?? 'Admin',
          headerStyle: { backgroundColor: colors.white },
          headerTintColor: colors.charcoal,
          headerTitleStyle: { fontFamily: serifFont, fontWeight: '700', color: colors.charcoal },
          headerShadowVisible: false,
          animation: 'slide_from_right',
          headerRight: () => <MenuButton />,
          contentStyle: { backgroundColor: colors.paper },
        })}
      >
        <Stack.Screen name="index" options={{ headerLeft: () => <LeaveButton /> }} />
      </Stack>
    </AdminGuard>
  );
}

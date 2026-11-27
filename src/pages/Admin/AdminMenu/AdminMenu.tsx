import type { ReactNode } from 'react';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text, YStack } from 'tamagui';
import {
  Building2,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  PackagePlus,
  ShoppingBag,
  Store,
  Tags,
  Truck,
  Users,
  BookOpen,
  type LucideIcon,
} from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { logout, selectUser } from '@/features/auth/authSlice';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { AdminScreen } from '@/features/admin/components/AdminUi/AdminUi';
import { colors } from '@/styles/colors';

const SECTIONS: { label: string; href: string; icon: LucideIcon }[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Products', href: '/admin/products', icon: BookOpen },
  { label: 'Categories', href: '/admin/categories', icon: Tags },
  { label: 'Accounts', href: '/admin/accounts', icon: Users },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
  { label: 'Shipments', href: '/admin/shipments', icon: Truck },
  { label: 'Suppliers', href: '/admin/suppliers', icon: Building2 },
  { label: 'Stock receipts', href: '/admin/stock-receipts', icon: PackagePlus },
];

function Row({ label, icon: Icon, onPress, first, danger }: { label: string; icon: LucideIcon; onPress: () => void; first: boolean; danger?: boolean }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      pressedScale={0.98}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.charcoal10,
      }}
    >
      <Icon size={20} color={danger ? colors.red600 : colors.forest} />
      <Text flex={1} text="left" fontSize={15} fontWeight="600" color={danger ? 'red600' : 'charcoal'}>
        {label}
      </Text>
      {!danger && <ChevronRight size={18} color={colors.charcoal50} />}
    </PressableScale>
  );
}

function MenuCard({ children, index }: { children: ReactNode; index: number }) {
  return (
    <Animated.View entering={FadeInDown.duration(220).delay(index * 60)}>
      <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" overflow="hidden">
        {children}
      </YStack>
    </Animated.View>
  );
}

/** Replaces the web admin sidebar: the sections of the back office, back to the store, and log out. */
export default function AdminMenu() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);

  const handleLogout = () => {
    // byUser: the admin guard then sends the user home instead of to the login screen.
    dispatch(logout({ byUser: true }));
    dispatch(showToast({ message: 'You have been logged out. Your cart is still here.' }));
  };

  return (
    <AdminScreen>
      {user && (
        <Text fontSize={13} color="charcoal60">
          Signed in as {user.fullName} ({user.email})
        </Text>
      )}
      <MenuCard index={0}>
        {SECTIONS.map((s, i) => (
          <Row key={s.href} label={s.label} icon={s.icon} first={i === 0} onPress={() => router.navigate(s.href as never)} />
        ))}
      </MenuCard>
      <MenuCard index={1}>
        <Row label="Back to store" icon={Store} first onPress={() => router.replace('/')} />
        <Row label="Log out" icon={LogOut} first={false} danger onPress={handleLogout} />
      </MenuCard>
    </AdminScreen>
  );
}

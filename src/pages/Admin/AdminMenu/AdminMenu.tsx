import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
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
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.charcoal10,
        backgroundColor: pressed ? colors.forest05 : 'transparent',
      })}
    >
      <Icon size={20} color={danger ? colors.red600 : colors.forest} />
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: danger ? colors.red600 : colors.charcoal }}>{label}</Text>
      {!danger && <ChevronRight size={18} color={colors.charcoal50} />}
    </Pressable>
  );
}

const card = { borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, overflow: 'hidden' } as const;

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
        <Text style={{ fontSize: 13, color: colors.charcoal60 }}>
          Signed in as {user.fullName} ({user.email})
        </Text>
      )}
      <View style={card}>
        {SECTIONS.map((s, i) => (
          <Row key={s.href} label={s.label} icon={s.icon} first={i === 0} onPress={() => router.navigate(s.href as never)} />
        ))}
      </View>
      <View style={card}>
        <Row label="Back to store" icon={Store} first onPress={() => router.replace('/')} />
        <Row label="Log out" icon={LogOut} first={false} danger onPress={handleLogout} />
      </View>
    </AdminScreen>
  );
}

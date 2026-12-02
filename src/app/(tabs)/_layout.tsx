import { Tabs } from 'expo-router';
import { BookOpen, House, Search, ShoppingCart, UserRound, type LucideIcon } from 'lucide-react-native';
import { useAppSelector } from '@/store/hooks';
import { selectCartCount } from '@/features/cart/cartSlice';
import { colors } from '@/styles/colors';

function icon(Icon: LucideIcon) {
  const TabIcon = ({ color, size }: { color: unknown; size: number }) => <Icon color={String(color)} size={size} />;
  TabIcon.displayName = 'TabIcon';
  return TabIcon;
}

export default function TabsLayout() {
  const cartCount = useAppSelector(selectCartCount);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.charcoal60,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.charcoal10 },
        sceneStyle: { backgroundColor: colors.paper },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon(House) }} />
      <Tabs.Screen name="catalogue" options={{ title: 'Catalogue', tabBarIcon: icon(Search) }} />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: icon(ShoppingCart),
          tabBarBadge: cartCount > 0 ? (cartCount > 99 ? '99+' : cartCount) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.white },
        }}
      />
      <Tabs.Screen name="library" options={{ title: 'Library', tabBarIcon: icon(BookOpen) }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}

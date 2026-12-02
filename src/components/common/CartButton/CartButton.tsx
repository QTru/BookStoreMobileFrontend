import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { useAppSelector } from '@/store/hooks';
import { selectCartCount } from '@/features/cart/cartSlice';
import { colors } from '@/styles/colors';

/** Icon button (for screen headers) that opens the cart tab, with the number of copies in it. */
export default function CartButton() {
  const count = useAppSelector(selectCartCount);

  return (
    <Pressable
      onPress={() => router.push('/cart' as never)}
      accessibilityRole="button"
      accessibilityLabel={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
      hitSlop={8}
      style={{ padding: 8 }}
    >
      <ShoppingCart size={24} color={colors.charcoal} />
      {count > 0 && (
        <View
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            minWidth: 20,
            height: 20,
            borderRadius: 10,
            paddingHorizontal: 4,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.accent,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.white }}>{count > 99 ? '99+' : count}</Text>
        </View>
      )}
    </Pressable>
  );
}

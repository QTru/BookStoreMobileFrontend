import { useEffect, useRef } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { Text, View } from 'tamagui';
import { useAppSelector } from '@/store/hooks';
import { selectCartCount } from '@/features/cart/cartSlice';
import { colors } from '@/styles/colors';

/** Icon button (for screen headers) that opens the cart tab, with the number of copies in it. */
export default function CartButton() {
  const count = useAppSelector(selectCartCount);

  // The badge bumps when the count changes (not on first render).
  const bump = useSharedValue(1);
  const previous = useRef(count);
  useEffect(() => {
    if (previous.current !== count) {
      bump.set(withSequence(withTiming(1.35, { duration: 90 }), withSpring(1, { damping: 8, stiffness: 220 })));
    }
    previous.current = count;
  }, [count, bump]);
  const badgeStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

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
        <Animated.View style={[{ position: 'absolute', right: 0, top: 0 }, badgeStyle]}>
          <View minW={20} h={20} rounded={10} px={4} items="center" justify="center" bg="accent">
            <Text fontSize={11} fontWeight="700" color="white">
              {count > 99 ? '99+' : count}
            </Text>
          </View>
        </Animated.View>
      )}
    </Pressable>
  );
}

import { useEffect, useRef } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { Heart } from 'lucide-react-native';
import { useWishlistToggle } from '@/features/wishlist/hooks/useWishlistToggle';
import { colors } from '@/styles/colors';

/** Wishlist heart of a book; pops with a small spring when the book gets added. */
export default function HeartButton({ bookId }: { bookId: number }) {
  // The wishlist belongs to an account: guests log in, then return to this book.
  const { wishlisted, toggle, isUpdating } = useWishlistToggle(bookId);
  const scale = useSharedValue(1);
  const previous = useRef(wishlisted);

  useEffect(() => {
    if (wishlisted && !previous.current) {
      scale.set(withSequence(withSpring(1.35, { damping: 6, stiffness: 300 }), withSpring(1, { damping: 8 })));
    }
    previous.current = wishlisted;
  }, [wishlisted, scale]);

  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      onPress={() => void toggle()}
      disabled={isUpdating}
      accessibilityRole="button"
      accessibilityState={{ selected: wishlisted, disabled: isUpdating }}
      accessibilityLabel={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      hitSlop={8}
      style={{ padding: 8, opacity: isUpdating ? 0.6 : 1 }}
    >
      <Animated.View style={pop}>
        <Heart size={24} color={wishlisted ? colors.accent : colors.charcoal} fill={wishlisted ? colors.accent : 'transparent'} />
      </Animated.View>
    </Pressable>
  );
}

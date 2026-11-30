import { useState } from 'react';
import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { BookOpenText, ShoppingCart } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import type { Variant } from '@/types/bookDetail.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { useAppSelector } from '@/store/hooks';
import QuantityStepper from '@/components/common/QuantityStepper/QuantityStepper';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { colors } from '@/styles/colors';
import { selectLineByVariant } from '@/features/cart/cartSlice';
import { isSoldOut, maxQuantity } from '@/features/cart/cartRules';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import { useRequireAuth } from '@/features/auth/hooks/useRequireAuth';
import { isDigital } from '../../bookDetailLabels';
import StockStatus from './StockStatus';

interface PurchaseProps {
  variant: Variant;
}

interface PurchasePanelProps extends PurchaseProps {
  slug: string;
  title: string;
}

const discountOf = (variant: Variant) =>
  variant.salePrice < variant.coverPrice ? Math.round((1 - variant.salePrice / variant.coverPrice) * 100) : 0;

/** Price, discount, stock and "in your cart" line of the selected edition. */
export default function PurchasePanel({ variant, slug, title }: PurchasePanelProps) {
  const inCart = useAppSelector(selectLineByVariant(variant.id))?.quantity ?? 0;
  const canAdd = maxQuantity(variant) - inCart > 0;
  const discountPercent = discountOf(variant);

  return (
    <YStack gap={12}>
      <XStack flexWrap="wrap" items="baseline" columnGap={12} rowGap={4}>
        <Text fontSize={28} fontWeight="700" color="accent">
          {formatCurrency(variant.salePrice)}
        </Text>
        {discountPercent > 0 && (
          <>
            <Text fontSize={15} color="charcoal50" textDecorationLine="line-through">
              {formatCurrency(variant.coverPrice)}
            </Text>
            <View rounded={4} bg="accent" px={6} py={2}>
              <Text fontSize={12} fontWeight="700" color="white">
                -{discountPercent}%
              </Text>
            </View>
          </>
        )}
      </XStack>

      <StockStatus variant={variant} />

      {inCart > 0 && (
        <Text fontSize={14} color="charcoal70">
          In your cart:{' '}
          <Text fontWeight="600" color="charcoal70">
            {inCart}
          </Text>
          {!canAdd && ' (maximum for this edition)'} ·{' '}
          <Text onPress={() => router.push('/cart')} fontWeight="600" color="accent">
            View cart
          </Text>
        </Text>
      )}

      {/* The reader opens PDF files only. */}
      {isDigital(variant) && variant.hasSample && variant.fileFormat === 'PDF' && (
        <Pressable
          onPress={() => router.push({ pathname: '/sample/[variantId]', params: { variantId: String(variant.id), title, slug } })}
          accessibilityRole="link"
          hitSlop={8}
        >
          <XStack items="center" gap={8}>
            <BookOpenText size={18} color={colors.forest} />
            <Text fontSize={14} fontWeight="600" color="forest">
              Read a sample
            </Text>
          </XStack>
        </Pressable>
      )}
    </YStack>
  );
}

interface PurchaseBarProps extends PurchaseProps {
  slug: string;
  title: string;
}

/** Sticky bottom bar: quantity, Add to cart, Buy now. Remount (key) when the edition changes. */
export function PurchaseBar({ variant, slug, title }: PurchaseBarProps) {
  const [quantity, setQuantity] = useState(1);
  const addToCart = useAddToCart();
  const requireAuth = useRequireAuth();
  const inCart = useAppSelector(selectLineByVariant(variant.id))?.quantity ?? 0;
  const digital = isDigital(variant);
  // Only in-stock copies are sold (no pre-orders): a sold-out edition cannot be added or bought.
  const soldOut = isSoldOut(variant);
  const remaining = Math.max(0, maxQuantity(variant) - inCart);
  const canAdd = remaining > 0;
  const addQuantity = Math.min(quantity, Math.max(1, remaining));

  const buyNow = () => {
    // Adds what can still be added (nothing when the cart already has the max), then opens the cart.
    // Guests keep the item in their cart and log in first, coming back to the cart afterwards.
    if (canAdd) addToCart(variant, slug, title, addQuantity);
    if (requireAuth('/cart')) router.push('/cart');
  };

  return (
    <XStack items="center" gap={8} px={16} py={10} bg="white" borderTopWidth={1} borderTopColor="charcoal10">
      {!digital && !soldOut && (
        <QuantityStepper value={addQuantity} max={Math.max(1, remaining)} onChange={setQuantity} disabled={!canAdd} />
      )}
      <PressableScale
        onPress={() => addToCart(variant, slug, title, addQuantity)}
        disabled={!canAdd}
        accessibilityRole="button"
        style={{ flex: 1 }}
      >
        <XStack h={44} items="center" justify="center" gap={6} rounded={8} bg={canAdd ? 'forest' : 'charcoal20'}>
          <ShoppingCart size={16} color={canAdd ? colors.paper : colors.charcoal50} />
          <Text numberOfLines={1} fontSize={14} fontWeight="600" color={canAdd ? 'paper' : 'charcoal50'}>
            {soldOut ? 'Out of stock' : 'Add to cart'}
          </Text>
        </XStack>
      </PressableScale>
      <PressableScale onPress={buyNow} disabled={soldOut} accessibilityRole="button" style={{ flex: 1 }}>
        <XStack h={44} items="center" justify="center" rounded={8} bg={soldOut ? 'charcoal20' : 'accent'}>
          <Text fontSize={14} fontWeight="600" color={soldOut ? 'charcoal50' : 'white'}>
            Buy now
          </Text>
        </XStack>
      </PressableScale>
    </XStack>
  );
}

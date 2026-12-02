import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import type { Variant } from '@/types/bookDetail.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { useAppSelector } from '@/store/hooks';
import QuantityStepper from '@/components/common/QuantityStepper/QuantityStepper';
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

const discountOf = (variant: Variant) =>
  variant.salePrice < variant.coverPrice ? Math.round((1 - variant.salePrice / variant.coverPrice) * 100) : 0;

/** Price, discount, stock and "in your cart" line of the selected edition. */
export default function PurchasePanel({ variant }: PurchaseProps) {
  const inCart = useAppSelector(selectLineByVariant(variant.id))?.quantity ?? 0;
  const canAdd = maxQuantity(variant) - inCart > 0;
  const discountPercent = discountOf(variant);

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12, rowGap: 4 }}>
        <Text style={{ fontSize: 28, fontWeight: '700', color: colors.accent }}>{formatCurrency(variant.salePrice)}</Text>
        {discountPercent > 0 && (
          <>
            <Text style={{ fontSize: 15, color: colors.charcoal50, textDecorationLine: 'line-through' }}>
              {formatCurrency(variant.coverPrice)}
            </Text>
            <View style={{ borderRadius: 4, backgroundColor: colors.accent, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.white }}>-{discountPercent}%</Text>
            </View>
          </>
        )}
      </View>

      <StockStatus variant={variant} />

      {inCart > 0 && (
        <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
          In your cart: <Text style={{ fontWeight: '600' }}>{inCart}</Text>
          {!canAdd && ' (maximum for this edition)'} ·{' '}
          <Text onPress={() => router.push('/cart')} style={{ fontWeight: '600', color: colors.accent }}>
            View cart
          </Text>
        </Text>
      )}
    </View>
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
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: colors.white,
        borderTopWidth: 1,
        borderTopColor: colors.charcoal10,
      }}
    >
      {!digital && !soldOut && (
        <QuantityStepper value={addQuantity} max={Math.max(1, remaining)} onChange={setQuantity} disabled={!canAdd} />
      )}
      <Pressable
        onPress={() => addToCart(variant, slug, title, addQuantity)}
        disabled={!canAdd}
        accessibilityRole="button"
        style={({ pressed }) => ({
          flex: 1,
          height: 44,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          borderRadius: 8,
          backgroundColor: canAdd ? colors.forest : colors.charcoal20,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <ShoppingCart size={16} color={canAdd ? colors.paper : colors.charcoal50} />
        <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '600', color: canAdd ? colors.paper : colors.charcoal50 }}>
          {soldOut ? 'Out of stock' : 'Add to cart'}
        </Text>
      </Pressable>
      <Pressable
        onPress={buyNow}
        disabled={soldOut}
        accessibilityRole="button"
        style={({ pressed }) => ({
          flex: 1,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 8,
          backgroundColor: soldOut ? colors.charcoal20 : colors.accent,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Text style={{ fontSize: 14, fontWeight: '600', color: soldOut ? colors.charcoal50 : colors.white }}>Buy now</Text>
      </Pressable>
    </View>
  );
}

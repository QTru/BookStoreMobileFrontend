import { Pressable, Text, View } from 'react-native';
import { ShoppingCart } from 'lucide-react-native';
import { useAppSelector } from '@/store/hooks';
import type { Variant } from '@/types/bookDetail.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { useGetBookDetailQuery } from '@/features/book-detail/services/bookDetailApi';
import { isDigital } from '@/features/book-detail/bookDetailLabels';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import Modal from '@/components/common/Modal/Modal';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { colors } from '@/styles/colors';
import { selectCartLines } from '../../cartSlice';
import { isSoldOut, maxQuantity } from '../../cartRules';
import { useAddToCart } from '../../hooks/useAddToCart';

interface FormatPickerProps {
  slug: string;
  title: string;
  onClose: () => void;
  /** Ignored on mobile (the web version anchored a popover under the button); kept so callers compile. */
  anchorRef?: unknown;
}

/**
 * Choose an edition (format) with its price and discount, then add it to the cart.
 * A bottom sheet; mount it only while it should be visible.
 */
export default function FormatPicker({ slug, title, onClose }: FormatPickerProps) {
  // Same cache entry as the book page: opening the picker also prefetches it.
  const { data: book, isLoading, error, refetch } = useGetBookDetailQuery(slug);
  const lines = useAppSelector(selectCartLines);
  const addToCart = useAddToCart();

  const add = (variant: Variant) => {
    addToCart(variant, slug, title);
    onClose();
  };

  return (
    <Modal open variant="sheet" title="Choose a format" description={title} onClose={onClose}>
      {isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={64} radius={8} />
          <Skeleton height={64} radius={8} />
        </View>
      ) : error || !book ? (
        <ErrorBanner message={error?.message ?? 'Failed to load formats'} onRetry={() => void refetch()} />
      ) : (
        <View style={{ gap: 8 }}>
          {book.variants.map((variant) => {
            const inCart = lines.find((l) => l.variantId === variant.id)?.quantity ?? 0;
            return (
              <VariantRow
                key={variant.id}
                variant={variant}
                inCart={inCart}
                full={inCart >= maxQuantity(variant)}
                onAdd={() => add(variant)}
              />
            );
          })}
        </View>
      )}
    </Modal>
  );
}

function VariantRow({ variant, inCart, full, onAdd }: { variant: Variant; inCart: number; full: boolean; onAdd: () => void }) {
  const discountPercent =
    variant.salePrice < variant.coverPrice ? Math.round((1 - variant.salePrice / variant.coverPrice) * 100) : 0;
  const soldOut = isSoldOut(variant);

  let status: string;
  if (isDigital(variant)) status = 'Digital – instant access';
  else if (soldOut) status = 'Out of stock';
  else status = `In stock (${variant.availableQuantity})`;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.charcoal10, padding: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{FORMAT_LABELS[variant.formatType]}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 }}>
          <Text style={{ fontWeight: '700', color: colors.accent }}>{formatCurrency(variant.salePrice)}</Text>
          {discountPercent > 0 && (
            <>
              <Text style={{ fontSize: 12, color: colors.charcoal50, textDecorationLine: 'line-through' }}>
                {formatCurrency(variant.coverPrice)}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.accent }}>-{discountPercent}%</Text>
            </>
          )}
        </View>
        <Text style={{ fontSize: 12, color: soldOut ? colors.red600 : colors.charcoal60 }}>
          {status}
          {inCart > 0 && <Text style={{ color: colors.forest }}> · In cart: {inCart}</Text>}
        </Text>
      </View>
      <Pressable
        onPress={onAdd}
        disabled={full}
        accessibilityRole="button"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          borderRadius: 8,
          backgroundColor: full ? colors.charcoal10 : colors.forest,
          paddingHorizontal: 12,
          paddingVertical: 10,
        }}
      >
        <ShoppingCart size={15} color={full ? colors.charcoal50 : colors.paper} />
        <Text style={{ fontSize: 14, fontWeight: '600', color: full ? colors.charcoal50 : colors.paper }}>
          {soldOut ? 'Sold out' : full ? 'Max' : 'Add'}
        </Text>
      </Pressable>
    </View>
  );
}

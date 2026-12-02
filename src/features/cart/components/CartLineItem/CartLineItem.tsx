import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AlertCircle, Check, ChevronDown, Trash2 } from 'lucide-react-native';
import BookCover from '@/components/common/BookCover/BookCover';
import QuantityStepper from '@/components/common/QuantityStepper/QuantityStepper';
import Modal from '@/components/common/Modal/Modal';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import type { BookDetail, Variant } from '@/types/bookDetail.types';
import type { CartLine } from '@/types/cart.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { isDigital } from '@/features/book-detail/bookDetailLabels';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';
import { isSoldOut, maxQuantity } from '../../cartRules';
import { useCartActions } from '../../hooks/useCartActions';

interface CartLineItemProps {
  line: CartLine;
  index: number;
  book: BookDetail;
  variant: Variant;
}

const variantLabel = (v: Variant) =>
  `${FORMAT_LABELS[v.formatType]} – ${formatCurrency(v.salePrice)}${isSoldOut(v) ? ' (Out of stock)' : ''}`;

/**
 * One edition in the cart: change format (bottom sheet), quantity (− at 1 removes) or remove it.
 * A sold-out edition keeps its line (greyed, quantity locked) until switched to another format or removed.
 */
export default function CartLineItem({ line, index, book, variant }: CartLineItemProps) {
  const actions = useCartActions();
  const [pickerOpen, setPickerOpen] = useState(false);
  const max = maxQuantity(variant);
  const soldOut = max === 0;
  const authors = book.contributors.filter((c) => c.role === 'AUTHOR').map((c) => c.name);
  const discountPercent =
    variant.salePrice < variant.coverPrice ? Math.round((1 - variant.salePrice / variant.coverPrice) * 100) : 0;
  const open = () => router.push(`/books/${book.slug}?variant=${variant.id}` as never);

  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 14 }}>
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={book.title} style={{ opacity: soldOut ? 0.5 : 1 }}>
        <BookCover src={book.coverImageUrl} title={book.title} iconSize={20} style={{ width: 64, borderRadius: 4 }} />
      </Pressable>

      <View style={{ flex: 1, gap: 6 }}>
        <Text onPress={open} numberOfLines={2} style={{ fontFamily: serifFont, fontWeight: '700', lineHeight: 20, color: colors.charcoal }}>
          {book.title}
        </Text>
        {authors.length > 0 && (
          <Text numberOfLines={1} style={{ fontSize: 13, color: colors.charcoal60 }}>
            {authors.join(', ')}
          </Text>
        )}

        <Pressable
          onPress={() => setPickerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Change format"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            gap: 6,
            borderRadius: 6,
            borderWidth: 1,
            borderColor: colors.charcoal20,
            backgroundColor: colors.white,
            paddingHorizontal: 8,
            paddingVertical: 5,
          }}
        >
          <Text style={{ fontSize: 13, color: colors.charcoal }}>{variantLabel(variant)}</Text>
          <ChevronDown size={14} color={colors.charcoal50} />
        </Pressable>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.accent }}>{formatCurrency(variant.salePrice)}</Text>
          {discountPercent > 0 && (
            <>
              <Text style={{ fontSize: 12, color: colors.charcoal50, textDecorationLine: 'line-through' }}>
                {formatCurrency(variant.coverPrice)}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.accent }}>-{discountPercent}%</Text>
            </>
          )}
        </View>
        {soldOut ? (
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.red600 }}>Out of stock – switch format or remove</Text>
        ) : (
          line.quantity >= max && max > 1 && <Text style={{ fontSize: 12, color: colors.charcoal50 }}>Max {max} in stock</Text>
        )}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {isDigital(variant) ? (
            <Text style={{ fontSize: 14, color: colors.charcoal60 }}>Qty 1</Text>
          ) : soldOut ? (
            <Text style={{ fontSize: 14, color: colors.charcoal60 }}>Qty {line.quantity}</Text>
          ) : (
            <QuantityStepper
              size="sm"
              min={0}
              value={line.quantity}
              max={max}
              onChange={(quantity) => actions.setQuantity(line, index, book.title, variant, quantity)}
            />
          )}
          <Text
            style={[
              { fontSize: 15 },
              soldOut ? { color: colors.charcoal50, textDecorationLine: 'line-through' } : { fontWeight: '700', color: colors.charcoal },
            ]}
          >
            {formatCurrency(variant.salePrice * line.quantity)}
          </Text>
        </View>

        <Pressable
          onPress={() => actions.remove(line, index, book.title)}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${book.title}`}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4 }}
        >
          <Trash2 size={15} color={colors.charcoal50} />
          <Text style={{ fontSize: 13, color: colors.charcoal50 }}>Remove</Text>
        </Pressable>
      </View>

      <Modal open={pickerOpen} variant="sheet" title="Change format" description={book.title} onClose={() => setPickerOpen(false)}>
        <View style={{ gap: 8 }}>
          {book.variants.map((v) => {
            const selected = v.id === variant.id;
            // Other sold-out editions can't be switched to.
            const disabled = !selected && isSoldOut(v);
            return (
              <Pressable
                key={v.id}
                disabled={disabled}
                onPress={() => {
                  if (!selected) actions.changeVariant(line, v);
                  setPickerOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: selected ? colors.forest : colors.charcoal10,
                  backgroundColor: selected ? colors.forest05 : colors.white,
                  padding: 12,
                  opacity: disabled ? 0.5 : 1,
                }}
              >
                <Text style={{ flex: 1, fontSize: 14, color: colors.charcoal }}>{variantLabel(v)}</Text>
                {selected && <Check size={18} color={colors.forest} />}
              </Pressable>
            );
          })}
        </View>
      </Modal>
    </View>
  );
}

/** A line whose book could not be shown: no longer for sale, or the request failed. */
export function CartLineProblem({
  title,
  message,
  onRemove,
  onRetry,
}: {
  title: string;
  message: string;
  onRemove: () => void;
  onRetry?: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
      <AlertCircle size={20} color={colors.amber500} />
      <Text style={{ flex: 1, fontSize: 14, color: colors.charcoal60 }}>
        <Text style={{ fontWeight: '600', color: colors.charcoal }}>{title}</Text> – {message}
      </Text>
      {onRetry && (
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.accent }}>Try again</Text>
        </Pressable>
      )}
      <Pressable onPress={onRemove} accessibilityRole="button" hitSlop={8}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.red600 }}>Remove</Text>
      </Pressable>
    </View>
  );
}

export function CartLineSkeleton() {
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 14 }}>
      <Skeleton width={64} height={96} radius={4} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton height={16} width="66%" />
        <Skeleton height={12} width="33%" />
        <Skeleton height={32} width={140} />
      </View>
    </View>
  );
}

import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { Text, XStack, YStack } from 'tamagui';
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
    <Animated.View layout={LinearTransition.duration(200)}>
      <XStack gap={12} py={14}>
        <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={book.title} style={{ opacity: soldOut ? 0.5 : 1 }}>
          <BookCover src={book.coverImageUrl} title={book.title} iconSize={20} style={{ width: 64, borderRadius: 4 }} />
        </Pressable>

        <YStack flex={1} gap={6}>
          <Text onPress={open} numberOfLines={2} style={{ fontFamily: serifFont }} lineHeight={1.25} fontWeight="700" color="charcoal" text="left">
            {book.title}
          </Text>
          {authors.length > 0 && (
            <Text numberOfLines={1} fontSize={13} color="charcoal60" text="left">
              {authors.join(', ')}
            </Text>
          )}

          <Pressable onPress={() => setPickerOpen(true)} accessibilityRole="button" accessibilityLabel="Change format" style={{ alignSelf: 'flex-start' }}>
            <XStack items="center" gap={6} rounded={6} borderWidth={1} borderColor="charcoal20" bg="white" px={8} py={5}>
              <Text fontSize={13} color="charcoal">
                {variantLabel(variant)}
              </Text>
              <ChevronDown size={14} color={colors.charcoal50} />
            </XStack>
          </Pressable>

          <XStack flexWrap="wrap" items="baseline" columnGap={8}>
            <Text fontSize={14} fontWeight="600" color="accent">
              {formatCurrency(variant.salePrice)}
            </Text>
            {discountPercent > 0 && (
              <>
                <Text fontSize={12} color="charcoal50" textDecorationLine="line-through">
                  {formatCurrency(variant.coverPrice)}
                </Text>
                <Text fontSize={12} fontWeight="600" color="accent">
                  -{discountPercent}%
                </Text>
              </>
            )}
          </XStack>
          {soldOut ? (
            <Text fontSize={12} fontWeight="600" color="red600" text="left">
              Out of stock – switch format or remove
            </Text>
          ) : (
            line.quantity >= max &&
            max > 1 && (
              <Text fontSize={12} color="charcoal50" text="left">
                Max {max} in stock
              </Text>
            )
          )}

          <XStack items="center" justify="space-between" gap={8}>
            {isDigital(variant) ? (
              <Text fontSize={14} color="charcoal60">
                Qty 1
              </Text>
            ) : soldOut ? (
              <Text fontSize={14} color="charcoal60">
                Qty {line.quantity}
              </Text>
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
              fontSize={15}
              color={soldOut ? 'charcoal50' : 'charcoal'}
              fontWeight={soldOut ? undefined : '700'}
              textDecorationLine={soldOut ? 'line-through' : 'none'}
            >
              {formatCurrency(variant.salePrice * line.quantity)}
            </Text>
          </XStack>

          <Pressable
            onPress={() => actions.remove(line, index, book.title)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${book.title}`}
            hitSlop={8}
            style={{ alignSelf: 'flex-start' }}
          >
            <XStack items="center" gap={4}>
              <Trash2 size={15} color={colors.charcoal50} />
              <Text fontSize={13} color="charcoal50">
                Remove
              </Text>
            </XStack>
          </Pressable>
        </YStack>

        <Modal open={pickerOpen} variant="sheet" title="Change format" description={book.title} onClose={() => setPickerOpen(false)}>
          <YStack gap={8}>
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
                >
                  <XStack
                    items="center"
                    justify="space-between"
                    rounded={8}
                    borderWidth={2}
                    borderColor={selected ? 'forest' : 'charcoal10'}
                    bg={selected ? 'forest05' : 'white'}
                    p={12}
                    opacity={disabled ? 0.5 : 1}
                  >
                    <Text flex={1} fontSize={14} color="charcoal" text="left">
                      {variantLabel(v)}
                    </Text>
                    {selected && <Check size={18} color={colors.forest} />}
                  </XStack>
                </Pressable>
              );
            })}
          </YStack>
        </Modal>
      </XStack>
    </Animated.View>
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
    <XStack items="center" gap={12} py={14}>
      <AlertCircle size={20} color={colors.amber500} />
      <Text flex={1} fontSize={14} color="charcoal60" text="left">
        <Text fontWeight="600" color="charcoal">
          {title}
        </Text>{' '}
        – {message}
      </Text>
      {onRetry && (
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
          <Text fontSize={14} fontWeight="600" color="accent">
            Try again
          </Text>
        </Pressable>
      )}
      <Pressable onPress={onRemove} accessibilityRole="button" hitSlop={8}>
        <Text fontSize={14} fontWeight="600" color="red600">
          Remove
        </Text>
      </Pressable>
    </XStack>
  );
}

export function CartLineSkeleton() {
  return (
    <XStack gap={12} py={14}>
      <Skeleton width={64} height={96} radius={4} />
      <YStack flex={1} gap={8}>
        <Skeleton height={16} width="66%" />
        <Skeleton height={12} width="33%" />
        <Skeleton height={32} width={140} />
      </YStack>
    </XStack>
  );
}

import { useCallback, useState } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import BookCover from '@/components/common/BookCover/BookCover';
import StarRating from '@/components/common/StarRating/StarRating';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import type { BookSummary } from '@/types/catalogue.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';
import { trackClick } from '@/features/tracking';
import FormatPicker from '@/features/cart/components/FormatPicker/FormatPicker';
import { FORMAT_LABELS } from '../../catalogueLabels';

interface BookCardProps {
  book: BookSummary;
  /** Sizing from the parent: `flex: 1` in the grid, a fixed `width` in a shelf. */
  style?: StyleProp<ViewStyle>;
  /** Where the card is shown (home, search, similar...): reported with its clicks. */
  surface?: string;
  /** Rank inside its list (0 is first). */
  position?: number;
  /** The recommendation list the card belongs to. */
  requestId?: string;
  /** One line under the authors, e.g. why the book is recommended. */
  note?: string;
}

const formatAuthors = (authors: string[]) =>
  authors.length <= 2 ? authors.join(', ') : `${authors.slice(0, 2).join(', ')} +${authors.length - 2}`;

export default function BookCard({ book, style, surface = 'other', position, requestId, note }: BookCardProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const closePicker = useCallback(() => setPickerOpen(false), []);
  const discountPercent =
    book.minSalePrice < book.minCoverPrice ? Math.round((1 - book.minSalePrice / book.minCoverPrice) * 100) : 0;

  return (
    <View bg="white" rounded={8} overflow="hidden" borderWidth={1} borderColor="charcoal10" style={style}>
      <PressableScale
        onPress={() => {
          trackClick(book.id, surface, position, requestId);
          router.push(`/books/${book.slug}` as never);
        }}
        accessibilityRole="link"
        accessibilityLabel={book.title}
        pressedScale={0.98}
        style={{ flex: 1 }}
      >
        <BookCover src={book.coverImageUrl} title={book.title}>
          {discountPercent > 0 && (
            <View position="absolute" l={8} t={8} rounded={4} bg="accent" px={6} py={2}>
              <Text fontSize={12} fontWeight="700" color="white">
                -{discountPercent}%
              </Text>
            </View>
          )}
        </BookCover>

        <YStack p={10} gap={5}>
          <Text numberOfLines={2} style={{ fontFamily: serifFont }} fontWeight="700" fontSize={14} color="charcoal" text="left">
            {book.title}
          </Text>
          <Text numberOfLines={1} fontSize={12} color="charcoal60" text="left">
            {formatAuthors(book.authors)}
          </Text>
          {note && (
            <Text numberOfLines={2} fontSize={12} fontWeight="500" color="forest" text="left">
              {note}
            </Text>
          )}

          {book.reviewCount > 0 ? (
            <StarRating rating={book.avgRating} reviewCount={book.reviewCount} size={12} />
          ) : (
            <Text fontSize={11} color="charcoal50" text="left">
              No reviews yet
            </Text>
          )}

          <XStack flexWrap="wrap" items="baseline" columnGap={6}>
            <Text fontWeight="700" color="accent">
              {book.hasPriceRange && (
                <Text fontSize={11} fontWeight="400" color="charcoal60">
                  From{' '}
                </Text>
              )}
              {formatCurrency(book.minSalePrice)}
            </Text>
            {discountPercent > 0 && (
              <Text fontSize={11} color="charcoal50" textDecorationLine="line-through">
                {formatCurrency(book.minCoverPrice)}
              </Text>
            )}
          </XStack>

          <XStack flexWrap="wrap" gap={4}>
            {book.formats.map((format) => (
              <Text key={format} rounded={4} bg="charcoal10" px={6} py={1} fontSize={10} color="charcoal70" overflow="hidden">
                {FORMAT_LABELS[format]}
              </Text>
            ))}
          </XStack>
        </YStack>
      </PressableScale>

      {/* Opens the format picker (price per edition). Disabled when every edition is sold out. */}
      <PressableScale
        onPress={() => setPickerOpen(true)}
        disabled={!book.inStock}
        accessibilityRole="button"
        accessibilityLabel={book.inStock ? `Add ${book.title} to cart` : 'Out of stock'}
        style={{ margin: 10, marginTop: 0 }}
      >
        <XStack items="center" justify="center" gap={6} rounded={6} py={9} bg={book.inStock ? 'forest' : 'charcoal10'}>
          <ShoppingCart size={15} color={book.inStock ? colors.paper : colors.charcoal50} />
          <Text fontSize={13} fontWeight="600" color={book.inStock ? 'paper' : 'charcoal50'}>
            {book.inStock ? 'Add to cart' : 'Out of stock'}
          </Text>
        </XStack>
      </PressableScale>

      {pickerOpen && <FormatPicker slug={book.slug} title={book.title} onClose={closePicker} />}
    </View>
  );
}

import { useCallback, useState } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import BookCover from '@/components/common/BookCover/BookCover';
import StarRating from '@/components/common/StarRating/StarRating';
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
    <View
      style={[
        {
          backgroundColor: colors.white,
          borderRadius: 8,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colors.charcoal10,
        },
        style,
      ]}
    >
      <Pressable
        onPress={() => {
          trackClick(book.id, surface, position, requestId);
          router.push(`/books/${book.slug}` as never);
        }}
        accessibilityRole="link"
        accessibilityLabel={book.title}
        style={{ flex: 1 }}
      >
        <BookCover src={book.coverImageUrl} title={book.title}>
          {discountPercent > 0 && (
            <View
              style={{
                position: 'absolute',
                left: 8,
                top: 8,
                borderRadius: 4,
                backgroundColor: colors.accent,
                paddingHorizontal: 6,
                paddingVertical: 2,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.white }}>-{discountPercent}%</Text>
            </View>
          )}
        </BookCover>

        <View style={{ padding: 10, gap: 5 }}>
          <Text numberOfLines={2} style={{ fontFamily: serifFont, fontWeight: '700', fontSize: 14, color: colors.charcoal }}>
            {book.title}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: colors.charcoal60 }}>
            {formatAuthors(book.authors)}
          </Text>
          {note && (
            <Text numberOfLines={2} style={{ fontSize: 12, fontWeight: '500', color: colors.forest }}>
              {note}
            </Text>
          )}

          {book.reviewCount > 0 ? (
            <StarRating rating={book.avgRating} reviewCount={book.reviewCount} size={12} />
          ) : (
            <Text style={{ fontSize: 11, color: colors.charcoal50 }}>No reviews yet</Text>
          )}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 }}>
            <Text style={{ fontWeight: '700', color: colors.accent }}>
              {book.hasPriceRange && <Text style={{ fontSize: 11, fontWeight: '400', color: colors.charcoal60 }}>From </Text>}
              {formatCurrency(book.minSalePrice)}
            </Text>
            {discountPercent > 0 && (
              <Text style={{ fontSize: 11, color: colors.charcoal50, textDecorationLine: 'line-through' }}>
                {formatCurrency(book.minCoverPrice)}
              </Text>
            )}
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {book.formats.map((format) => (
              <Text
                key={format}
                style={{
                  borderRadius: 4,
                  backgroundColor: colors.charcoal10,
                  paddingHorizontal: 6,
                  paddingVertical: 1,
                  fontSize: 10,
                  color: colors.charcoal70,
                  overflow: 'hidden',
                }}
              >
                {FORMAT_LABELS[format]}
              </Text>
            ))}
          </View>
        </View>
      </Pressable>

      {/* Opens the format picker (price per edition). Disabled when every edition is sold out. */}
      <Pressable
        onPress={() => setPickerOpen(true)}
        disabled={!book.inStock}
        accessibilityRole="button"
        accessibilityLabel={book.inStock ? `Add ${book.title} to cart` : 'Out of stock'}
        style={{
          margin: 10,
          marginTop: 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          borderRadius: 6,
          paddingVertical: 9,
          backgroundColor: book.inStock ? colors.forest : colors.charcoal10,
        }}
      >
        <ShoppingCart size={15} color={book.inStock ? colors.paper : colors.charcoal50} />
        <Text style={{ fontSize: 13, fontWeight: '600', color: book.inStock ? colors.paper : colors.charcoal50 }}>
          {book.inStock ? 'Add to cart' : 'Out of stock'}
        </Text>
      </Pressable>

      {pickerOpen && <FormatPicker slug={book.slug} title={book.title} onClose={closePicker} />}
    </View>
  );
}

import { FlatList, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import BookCover from '@/components/common/BookCover/BookCover';
import StarRating from '@/components/common/StarRating/StarRating';
import type { BookSummary } from '@/types/catalogue.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface RelatedBooksProps {
  title: string;
  books: BookSummary[];
}

const CARD_WIDTH = 130;

/** A horizontal shelf of compact book cards; renders nothing when the list is empty. */
export default function RelatedBooks({ title, books }: RelatedBooksProps) {
  if (books.length === 0) return null;

  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 20, fontWeight: '700', color: colors.charcoal }}>
        {title}
      </Text>
      <FlatList
        horizontal
        data={books}
        keyExtractor={(book) => String(book.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12 }}
        renderItem={({ item: book }) => {
          const hasDiscount = book.minSalePrice < book.minCoverPrice;
          return (
            <Pressable
              onPress={() => router.push(`/books/${book.slug}` as never)}
              accessibilityRole="link"
              accessibilityLabel={book.title}
              style={{ width: CARD_WIDTH, gap: 6 }}
            >
              <BookCover src={book.coverImageUrl} title={book.title} iconSize={28} style={{ width: CARD_WIDTH, borderRadius: 8 }} />
              <Text numberOfLines={2} style={{ fontFamily: serifFont, fontSize: 14, fontWeight: '700', color: colors.charcoal }}>
                {book.title}
              </Text>
              {book.reviewCount > 0 && <StarRating rating={book.avgRating} size={12} />}
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.accent }}>
                {book.hasPriceRange && <Text style={{ fontSize: 11, fontWeight: '400', color: colors.charcoal60 }}>From </Text>}
                {formatCurrency(book.minSalePrice)}
                {hasDiscount && (
                  <Text style={{ fontSize: 11, fontWeight: '400', color: colors.charcoal50, textDecorationLine: 'line-through' }}>
                    {' '}
                    {formatCurrency(book.minCoverPrice)}
                  </Text>
                )}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

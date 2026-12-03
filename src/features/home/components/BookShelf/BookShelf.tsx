import { FlatList, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import BookCard from '@/features/catalogue/components/BookCard/BookCard';
import BookCardSkeleton from '@/features/catalogue/components/BookCard/BookCardSkeleton';
import { useImpressions } from '@/features/tracking';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import type { BookSummary } from '@/types/catalogue.types';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface BookShelfProps {
  title: string;
  books: BookSummary[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  /** Catalogue link showing the same list (and sharing its cache entry). */
  viewAllTo?: string;
  /** Where the shelf is shown, reported with its cards' impressions and clicks (e.g. 'for-you', 'similar'). */
  surface?: string;
  /** The recommendation list behind the shelf, if it is one. */
  requestId?: string;
  /** A line per book id shown under its authors (the reasons of a recommendation). */
  notes?: Map<number, string>;
}

const SKELETONS = Array.from({ length: 5 }, (_, i) => i);
const CARD_WIDTH = 160;

/** One horizontally scrolling row of book cards. Renders nothing when loaded and empty. */
export default function BookShelf({ title, books, loading, error, onRetry, viewAllTo, surface = 'home', requestId, notes }: BookShelfProps) {
  const impressions = useImpressions<BookSummary>({ surface, bookId: (book) => book.id, requestId });
  if (!loading && !error && books.length === 0) return null;

  return (
    <View>
      <View style={{ marginBottom: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
        <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 22, fontWeight: '700', color: colors.charcoal }}>
          {title}
        </Text>
        {viewAllTo && (
          <Pressable onPress={() => router.push(viewAllTo as never)} accessibilityRole="link" hitSlop={8}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.accent }}>View all</Text>
          </Pressable>
        )}
      </View>

      {/* Each shelf fails on its own; the other shelves keep working. */}
      {error && books.length === 0 ? (
        <ErrorBanner message={error} onRetry={onRetry} />
      ) : loading ? (
        <FlatList
          horizontal
          scrollEnabled={false}
          data={SKELETONS}
          keyExtractor={(i) => String(i)}
          renderItem={() => <BookCardSkeleton style={{ width: CARD_WIDTH }} />}
          ItemSeparatorComponent={Separator}
          style={{ marginHorizontal: -16 }}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        />
      ) : (
        // Bleeds to the screen edges (negative margin cancels the screen padding).
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          {...impressions}
          data={books}
          keyExtractor={(book) => String(book.id)}
          renderItem={({ item, index }) => (
            <BookCard
              book={item}
              style={{ width: CARD_WIDTH }}
              surface={surface}
              position={index}
              requestId={requestId}
              note={notes?.get(item.id)}
            />
          )}
          ItemSeparatorComponent={Separator}
          style={{ marginHorizontal: -16 }}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        />
      )}
    </View>
  );
}

function Separator() {
  return <View style={{ width: 12 }} />;
}

import { FlatList, Pressable } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text, View, XStack } from 'tamagui';
import BookCard from '@/features/catalogue/components/BookCard/BookCard';
import BookCardSkeleton from '@/features/catalogue/components/BookCard/BookCardSkeleton';
import { useImpressions } from '@/features/tracking';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import type { BookSummary } from '@/types/catalogue.types';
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
    <Animated.View entering={FadeInDown.duration(220)}>
      <XStack mb={12} items="flex-end" justify="space-between" gap={16}>
        <Text role="heading" style={{ fontFamily: serifFont }} fontSize={22} fontWeight="700" color="charcoal">
          {title}
        </Text>
        {viewAllTo && (
          <Pressable onPress={() => router.push(viewAllTo as never)} accessibilityRole="link" hitSlop={8}>
            <Text fontSize={14} fontWeight="600" color="accent">
              View all
            </Text>
          </Pressable>
        )}
      </XStack>

      {/* Each shelf fails on its own; the other shelves keep working. */}
      {error && books.length === 0 ? (
        <ErrorBanner message={error} onRetry={onRetry} />
      ) : loading ? (
        <FlatList
          key="skeleton"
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
        // A different key: FlatList refuses a changed onViewableItemsChanged, so the loaded list must be a new instance.
        <FlatList
          key="books"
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
    </Animated.View>
  );
}

function Separator() {
  return <View w={12} />;
}

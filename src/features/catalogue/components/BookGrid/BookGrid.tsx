import type { ReactElement } from 'react';
import { FlatList } from 'react-native';
import { PackageOpen, SearchX } from 'lucide-react-native';
import { View } from 'tamagui';
import Button from '@/components/common/Button/Button';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import LoadMore from '@/components/common/LoadMore/LoadMore';
import type { BookSummary } from '@/types/catalogue.types';
import { useImpressions } from '@/features/tracking';
import BookCard from '../BookCard/BookCard';
import BookCardSkeleton from '../BookCard/BookCardSkeleton';

interface BookGridProps {
  /** null until the first page arrives. */
  books: BookSummary[] | null;
  loading: boolean;
  skeletonCount?: number;
  /** Whether any filter is applied; decides which empty message to show. */
  hasFilters: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  loadMoreFailed: boolean;
  onLoadMore: () => void;
  onClearFilters: () => void;
  /** Search box, toolbar, chips and error banner, rendered above the cards. */
  header: ReactElement;
  onRefresh: () => void;
  /** Where the cards are shown ('search' when a text is searched), reported with impressions and clicks. */
  surface?: string;
}

type Item = BookSummary | { id: string; spacer: true };

const isSpacer = (item: Item): item is { id: string; spacer: true } => 'spacer' in item;

/** Two-column grid with infinite scroll: the next page loads when the end is near. */
export default function BookGrid({
  books,
  loading,
  skeletonCount = 6,
  hasFilters,
  hasMore,
  loadingMore,
  loadMoreFailed,
  onLoadMore,
  onClearFilters,
  header,
  onRefresh,
  surface = 'catalogue',
}: BookGridProps) {
  const impressions = useImpressions<Item>({ surface, bookId: (item) => (isSpacer(item) ? null : item.id) });
  const showSkeleton = books === null && loading;
  let data: Item[] = [];
  if (showSkeleton) {
    data = Array.from({ length: skeletonCount }, (_, i) => ({ id: `sk-${i}`, spacer: true as const }));
  } else if (books) {
    // An odd last card would stretch across both columns, so fill the gap.
    data = books.length % 2 === 1 && !hasMore ? [...books, { id: 'spacer', spacer: true as const }] : books;
  }

  return (
    <FlatList<Item>
      {...impressions}
      data={data}
      keyExtractor={(item) => String(item.id)}
      numColumns={2}
      columnWrapperStyle={{ gap: 12 }}
      contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onEndReached={() => hasMore && !loadMoreFailed && onLoadMore()}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={header}
      renderItem={({ item, index }) =>
        isSpacer(item) ? (
          showSkeleton ? <BookCardSkeleton style={{ flex: 1 }} /> : <View flex={1} />
        ) : (
          <BookCard book={item} style={{ flex: 1 }} surface={surface} position={index} />
        )
      }
      ListEmptyComponent={
        books && books.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="No books match these filters"
              text="Try removing a filter or widening the price range."
              action={<Button onPress={onClearFilters}>Clear filters</Button>}
            />
          ) : (
            <EmptyState
              icon={PackageOpen}
              title="No books available yet"
              text="There are no products in the store right now. Please check back later."
            />
          )
        ) : undefined
      }
      ListFooterComponent={
        books && books.length > 0 ? (
          <LoadMore
            loading={loadingMore}
            hasMore={hasMore || loadMoreFailed}
            onLoadMore={onLoadMore}
            endText={loadMoreFailed ? undefined : 'You have reached the end'}
          />
        ) : undefined
      }
      onRefresh={onRefresh}
      refreshing={false}
    />
  );
}

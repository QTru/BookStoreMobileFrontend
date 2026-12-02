import { useGetBookReviewsInfiniteQuery } from '../services/bookDetailApi';

/** First page loads with the book; loadMore() appends the next page ("Show more"). */
export function useBookReviews(slug: string) {
  const { data, isLoading, isFetchingNextPage, hasNextPage, error, fetchNextPage } =
    useGetBookReviewsInfiniteQuery(slug);

  return {
    reviews: data?.pages.flatMap((page) => page.content) ?? [],
    loading: isLoading,
    loadingMore: isFetchingNextPage,
    hasMore: hasNextPage,
    error: error ? (error.message ?? 'Failed to load reviews') : null,
    loadMore: () => {
      if (!isFetchingNextPage) void fetchNextPage();
    },
  };
}

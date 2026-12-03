import { useMemo } from 'react';
import { RECOMMENDATION_POLL_MS } from '@/config/env';
import { usePolling } from '@/hooks/usePolling';
import BookShelf from '@/features/home/components/BookShelf/BookShelf';
import { selectUser } from '@/features/auth/authSlice';
import { useAppSelector } from '@/store/hooks';
import type { Recommendations } from '@/types/recommendation.types';
import { isPersonal, reasonsText } from '../../recommendationLabels';
import { useGetRecommendedForYouQuery, useGetSimilarBooksQuery } from '../../services/recommendationApi';

interface ShelfProps {
  title: string;
  recommendations: Recommendations | undefined;
  loading: boolean;
  /** Where the cards are reported to be shown, with their rank and the list's request id. */
  surface: string;
  showReasons: boolean;
}

/**
 * A row of recommended books. A failed or empty list shows nothing (the page works without recommendations), and every
 * card reports its impression and click with the list's request id, so the list can be measured.
 */
function RecommendedShelf({ title, recommendations, loading, surface, showReasons }: ShelfProps) {
  const items = recommendations?.items;
  const books = useMemo(() => (items ?? []).map((item) => item.book), [items]);
  const notes = useMemo(
    () =>
      showReasons
        ? new Map((items ?? []).map((item) => [item.book.id, reasonsText(item.reasons)] as const))
        : undefined,
    [items, showReasons],
  );

  return (
    <BookShelf
      title={title}
      books={books}
      loading={loading}
      error={null}
      onRetry={() => undefined}
      surface={surface}
      requestId={recommendations?.requestId}
      notes={notes}
    />
  );
}

/** Home page: books picked for this visitor, or what is popular while we know nothing about them. */
export function ForYouShelf() {
  const user = useAppSelector(selectUser);
  // Asked again when the page is opened a minute after the last time: what the visitor did meanwhile changes the list.
  const { data, isLoading } = useGetRecommendedForYouQuery(user?.id ?? 0, {
    refetchOnMountOrArgChange: 60,
    refetchOnFocus: false,
    ...usePolling(RECOMMENDATION_POLL_MS),
  });
  const title = data && !isPersonal(data.items) ? 'Popular right now' : 'Recommended for you';
  return <RecommendedShelf title={title} recommendations={data} loading={isLoading} surface="for-you" showReasons />;
}

/** Book page: books like this one. Every card is similar to the same book, so no reason is repeated on them. */
export function SimilarBooksShelf({ slug }: { slug: string }) {
  const { data, isLoading } = useGetSimilarBooksQuery(slug, { refetchOnFocus: false });
  return (
    <RecommendedShelf
      title="You may also like"
      recommendations={data}
      loading={isLoading}
      surface="similar"
      showReasons={false}
    />
  );
}

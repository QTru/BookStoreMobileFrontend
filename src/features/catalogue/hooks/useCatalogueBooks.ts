import { useCallback, useMemo, useState } from 'react';
import { CATALOGUE_POLL_MS } from '@/config/env';
import { usePolling } from '@/hooks/usePolling';
import { useAppDispatch } from '@/store/hooks';
import type { BookSummary, CatalogueFacets, CatalogueQuery, CategoryOption } from '@/types/catalogue.types';
import { catalogueApi, useGetCatalogueFiltersQuery, useSearchBooksQuery } from '../services/catalogueApi';

/**
 * Infinite list over the paged API. Page 1 is a normal cached RTK Query subscription (polled and
 * refreshed on foreground, shares its cache entry with the home shelves); later pages are fetched on
 * demand with `loadMore` and kept in local state, which resets whenever the filters change.
 */
export function useCatalogueBooks(query: CatalogueQuery) {
  const dispatch = useAppDispatch();
  const { data, currentData, isFetching, error, refetch } = useSearchBooksQuery(query, usePolling(CATALOGUE_POLL_MS));

  const key = JSON.stringify(query);
  const [extra, setExtra] = useState<{ key: string; pages: BookSummary[][]; failed: boolean; loading: boolean }>({
    key,
    pages: [],
    failed: false,
    loading: false,
  });
  // A state object from an older filter set is simply ignored.
  const current = useMemo(
    () => (extra.key === key ? extra : { key, pages: [], failed: false, loading: false }),
    [extra, key],
  );

  const loadedPages = 1 + current.pages.length;
  const totalPages = currentData?.totalPages ?? data?.totalPages ?? 1;
  const hasMore = !!currentData && loadedPages < totalPages;

  const loadMore = useCallback(async () => {
    if (!hasMore || current.loading || isFetching) return;
    setExtra({ ...current, loading: true, failed: false });
    try {
      const next = await dispatch(
        catalogueApi.endpoints.searchBooks.initiate({ ...query, page: loadedPages + 1 }, { subscribe: false }),
      ).unwrap();
      setExtra((prev) => ({
        key,
        pages: [...(prev.key === key ? prev.pages : []), next.content],
        failed: false,
        loading: false,
      }));
    } catch {
      setExtra((prev) => ({ ...(prev.key === key ? prev : { key, pages: [] }), failed: true, loading: false }));
    }
  }, [hasMore, current, isFetching, dispatch, query, loadedPages, key]);

  const retry = useCallback(() => {
    setExtra({ key, pages: [], failed: false, loading: false });
    void refetch();
  }, [key, refetch]);

  // Page 1 can be refreshed by polling while later pages are older: drop duplicates by id.
  const seen = new Set<number>();
  const books = data
    ? [data.content, ...current.pages].flat().filter((b) => !seen.has(b.id) && seen.add(b.id))
    : null;

  return {
    books,
    totalElements: data?.totalElements ?? null,
    // Skeleton only when the query changed; background refreshes stay silent.
    loading: isFetching && currentData === undefined,
    loadingMore: current.loading,
    loadMoreFailed: current.failed,
    hasMore,
    loadMore,
    error: error && !data ? (error.message ?? 'Failed to load books') : null,
    // A refresh of page 1 failed but the books of the last load are still shown.
    stale: !!error && !!data,
    retry,
  };
}

const NO_CATEGORIES: CategoryOption[] = [];
const NO_FACETS: CatalogueFacets = { publishers: [], authors: [], languages: [] };

/** Categories and filter options (publishers, authors, languages); cached for an hour. */
export function useCatalogueMeta() {
  const { data, isError, refetch } = useGetCatalogueFiltersQuery();

  return {
    categories: data?.categories ?? NO_CATEGORIES,
    facets: data ?? NO_FACETS,
    // Only reload when the load failed (nothing to show yet).
    retry: () => {
      if (isError) void refetch();
    },
  };
}

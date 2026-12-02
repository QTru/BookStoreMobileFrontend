import { useEffect, useMemo } from 'react';
import { shallowEqual } from 'react-redux';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import type { BookDetail, Variant } from '@/types/bookDetail.types';
import type { CartLine } from '@/types/cart.types';
import { bookDetailApi } from '@/features/book-detail/services/bookDetailApi';
import { selectCartLines } from '../cartSlice';

export type CartItem =
  | { status: 'loading' | 'error'; line: CartLine; index: number }
  /** The book is no longer for sale (404) or the edition was withdrawn. */
  | { status: 'unavailable'; line: CartLine; index: number; book?: BookDetail }
  | { status: 'ready'; line: CartLine; index: number; book: BookDetail; variant: Variant };

/**
 * Cart lines joined with fresh book data (price, stock, editions). One getBookDetail request per
 * book, shared with the book page cache and refreshed on window focus like every query.
 */
export function useCartItems() {
  const dispatch = useAppDispatch();
  const lines = useAppSelector(selectCartLines);
  const slugs = useMemo(() => [...new Set(lines.map((l) => l.slug))], [lines]);
  const slugKey = slugs.join('|');

  // Keep a subscription per book while the cart is open (same as calling the hook per book).
  useEffect(() => {
    const subscriptions = slugKey
      .split('|')
      .filter(Boolean)
      .map((slug) => dispatch(bookDetailApi.endpoints.getBookDetail.initiate(slug)));
    return () => subscriptions.forEach((s) => s.unsubscribe());
  }, [dispatch, slugKey]);

  // Memoized selectors return the same object while a book's cache entry is unchanged.
  const selectors = useMemo(
    () =>
      slugKey
        .split('|')
        .filter(Boolean)
        .map((slug) => [slug, bookDetailApi.endpoints.getBookDetail.select(slug)] as const),
    [slugKey],
  );
  const results = useAppSelector((state) => selectors.map(([, select]) => select(state)), shallowEqual);

  const items = useMemo<CartItem[]>(() => {
    const bySlug = new Map(selectors.map(([slug], i) => [slug, results[i]]));
    return lines.map((line, index): CartItem => {
      const result = bySlug.get(line.slug);
      const book = result?.data;
      if (book) {
        const variant = book.variants.find((v) => v.id === line.variantId);
        return variant ? { status: 'ready', line, index, book, variant } : { status: 'unavailable', line, index, book };
      }
      if (result?.isError) {
        const notFound = !!result.error && 'status' in result.error && result.error.status === 404;
        return { status: notFound ? 'unavailable' : 'error', line, index };
      }
      return { status: 'loading', line, index };
    });
  }, [lines, results, selectors]);

  const retry = (slug: string) =>
    void dispatch(bookDetailApi.endpoints.getBookDetail.initiate(slug, { forceRefetch: true })).unsubscribe();

  return { items, retry };
}

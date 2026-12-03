import type { CatalogueQuery } from '@/types/catalogue.types';
import { normalizeText } from '@/utils/normalizeText';
import { track } from './tracker';

/** A surface name the backend accepts (a-z, 0-9, _ and -, at most 30 characters). */
export const toSurface = (name: string) =>
  normalizeText(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);

export const trackClick = (bookId: number, surface: string, position?: number, requestId?: string) =>
  track({ type: 'CLICK', bookId, surface, position, requestId });

/** via: submit (Enter or the button), all ("See all results"), suggest-author. Only a finished search counts, not each key. */
export function trackSearch(q: string, via: 'submit' | 'all' | 'suggest-author', extra: Record<string, unknown> = {}) {
  const text = q.trim().slice(0, 100);
  if (!text) return;
  track({ type: 'SEARCH', surface: 'searchbar', props: { q: text, normalized: normalizeText(text), via, ...extra } });
}

/** A guest's cart lives in the browser, so the browser reports it (a signed-in cart is recorded by the backend). */
export const trackGuestCart = (type: 'CART_ADD' | 'CART_REMOVE', variantId: number, slug: string, quantity?: number) =>
  track({ type, props: { variantId, slug, ...(quantity === undefined ? {} : { quantity }) } });

const changed = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);

/** The catalogue filters that are set, as the event carries them. */
function activeFilters(query: CatalogueQuery) {
  const filters: Record<string, unknown> = {};
  if (query.categoryIds.length) filters.categories = query.categoryIds;
  if (query.minPrice !== null) filters.priceFrom = query.minPrice;
  if (query.maxPrice !== null) filters.priceTo = query.maxPrice;
  if (query.formats.length) filters.formats = query.formats;
  if (query.publisherIds.length) filters.publishers = query.publisherIds;
  if (query.authorIds.length) filters.authors = query.authorIds;
  if (query.inStockOnly) filters.inStock = true;
  if (query.onSaleOnly) filters.onSale = true;
  if (query.language) filters.language = query.language;
  return filters;
}

/**
 * Reports what a change of the catalogue controls was: a new sort order (SORT), or a changed filter (FILTER, carrying
 * the filters now in force). Page size, paging and the search text are not filter changes.
 */
export function trackCatalogueChange(before: CatalogueQuery, patch: Partial<CatalogueQuery>) {
  const after = { ...before, ...patch };
  if (patch.sort !== undefined && patch.sort !== before.sort) {
    track({ type: 'SORT', surface: 'catalogue', props: { sort: patch.sort, q: before.q.trim() || undefined } });
  }
  if (changed(activeFilters(before), activeFilters(after))) {
    track({
      type: 'FILTER',
      surface: 'catalogue',
      props: { ...activeFilters(after), q: before.q.trim() || undefined },
    });
  }
}

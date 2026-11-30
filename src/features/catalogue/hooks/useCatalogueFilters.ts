import { useCallback, useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import type { CatalogueQuery, FormatType, SortOption } from '@/types/catalogue.types';
import { trackCatalogueChange } from '@/features/tracking';

export const PAGE_SIZES = [12, 24, 48] as const;
const DEFAULT_SIZE = PAGE_SIZES[0];
const SORTS: SortOption[] = ['newest', 'price_asc', 'price_desc', 'rating', 'title', 'bestselling', 'discount'];
const FORMATS: FormatType[] = ['PAPERBACK', 'HARDCOVER', 'EBOOK', 'AUDIOBOOK'];

export type FilterPatch = Partial<Omit<CatalogueQuery, 'page'>>;

type Params = Pick<URLSearchParams, 'get'>;

const parseIds = (value: string | null) =>
  (value ?? '')
    .split(',')
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);

const parseNumber = (value: string | null) => {
  if (value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

function parseQuery(params: Params): CatalogueQuery {
  const sort = params.get('sort') as SortOption;
  const size = Number(params.get('size'));
  const page = Number(params.get('page'));

  return {
    q: params.get('q') ?? '',
    categoryIds: parseIds(params.get('cat')),
    minPrice: parseNumber(params.get('min')),
    maxPrice: parseNumber(params.get('max')),
    formats: (params.get('fmt') ?? '').split(',').filter((f): f is FormatType => FORMATS.includes(f as FormatType)),
    publisherIds: parseIds(params.get('pub')),
    authorIds: parseIds(params.get('author')),
    inStockOnly: params.get('inStock') === '1',
    onSaleOnly: params.get('sale') === '1',
    language: params.get('lang') || null,
    sort: SORTS.includes(sort) ? sort : 'newest',
    page: Number.isInteger(page) && page > 0 ? page : 1,
    size: (PAGE_SIZES as readonly number[]).includes(size) ? size : DEFAULT_SIZE,
  };
}

// Only non-default values are written, so the URL stays short.
function toParams(query: CatalogueQuery): URLSearchParams {
  const params = new URLSearchParams();
  const set = (key: string, value: string | null) => {
    if (value) params.set(key, value);
  };
  set('q', query.q.trim() || null);
  set('cat', query.categoryIds.join(','));
  set('min', query.minPrice === null ? null : String(query.minPrice));
  set('max', query.maxPrice === null ? null : String(query.maxPrice));
  set('fmt', query.formats.join(','));
  set('pub', query.publisherIds.join(','));
  set('author', query.authorIds.join(','));
  set('inStock', query.inStockOnly ? '1' : null);
  set('sale', query.onSaleOnly ? '1' : null);
  set('lang', query.language);
  set('sort', query.sort === 'newest' ? null : query.sort);
  set('page', query.page > 1 ? String(query.page) : null);
  set('size', query.size === DEFAULT_SIZE ? null : String(query.size));
  return params;
}

/**
 * A catalogue link plus the exact query the catalogue will build from it. Searching with that
 * query elsewhere (e.g. a home page shelf) shares the RTK Query cache entry with the catalogue.
 */
export function catalogueLink(patch: FilterPatch = {}): { to: string; query: CatalogueQuery } {
  const query = { ...parseQuery(new URLSearchParams()), ...patch };
  const search = toParams(query).toString();
  return { to: search ? `/catalogue?${search}` : '/catalogue', query };
}

const PARAM_KEYS = ['q', 'cat', 'min', 'max', 'fmt', 'pub', 'author', 'inStock', 'sale', 'lang', 'sort', 'page', 'size'];

/** Writes the query into the route params; keys that are not in the query are cleared. */
function writeParams(query: CatalogueQuery) {
  const params = toParams(query);
  const next: Record<string, string | undefined> = {};
  PARAM_KEYS.forEach((key) => (next[key] = params.get(key) ?? undefined));
  router.setParams(next);
}

/**
 * Catalogue filters live in the route params (same names as the web URL), so
 * `router.push('/catalogue?q=...')` from the search bar and category tiles works.
 * Mobile uses infinite scroll: `query.page` is always 1 and the list accumulates further pages itself.
 */
export function useCatalogueFilters() {
  const rawParams = useLocalSearchParams();
  // Route params get a new object on every render; key on their content instead.
  const paramsKey = JSON.stringify(rawParams);
  const query = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(JSON.parse(paramsKey) as Record<string, string | string[]>).forEach(([key, value]) => {
      const single = Array.isArray(value) ? value[0] : value;
      if (single !== undefined) params.set(key, single);
    });
    return { ...parseQuery(params), page: 1 };
  }, [paramsKey]);

  // A changed sort order or filter is reported (the search text and paging are not).
  const updateFilters = useCallback(
    (patch: FilterPatch) => {
      trackCatalogueChange(query, patch);
      writeParams({ ...query, ...patch, page: 1 });
    },
    [query],
  );

  const clearFilters = useCallback(
    () => writeParams({ ...parseQuery(new URLSearchParams()), sort: query.sort, size: query.size }),
    [query.sort, query.size],
  );

  const activeFilterCount =
    (query.q ? 1 : 0) +
    query.categoryIds.length +
    (query.minPrice !== null || query.maxPrice !== null ? 1 : 0) +
    query.formats.length +
    query.publisherIds.length +
    query.authorIds.length +
    (query.inStockOnly ? 1 : 0) +
    (query.onSaleOnly ? 1 : 0) +
    (query.language ? 1 : 0);

  return { query, updateFilters, clearFilters, activeFilterCount };
}

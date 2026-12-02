import { baseApi } from '@/services/baseApi';
import { FILTERS_CACHE_SEC } from '@/config/env';
import type { BookSummary, CatalogueFilters, CatalogueQuery, Page } from '@/types/catalogue.types';

// Backend: BookStoreBackend controllers/CatalogueController.java

export const catalogueApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Categories, publishers, authors and languages for the filter sidebar. */
    getCatalogueFilters: build.query<CatalogueFilters, void>({
      query: () => '/api/catalogue/filters',
      keepUnusedDataFor: FILTERS_CACHE_SEC,
    }),

    /** One page of books. The URL uses 1-based pages; the API is 0-based like Spring. */
    searchBooks: build.query<Page<BookSummary>, CatalogueQuery>({
      query: (query) => ({
        url: '/api/catalogue/books',
        params: {
          q: query.q.trim(),
          categoryIds: query.categoryIds,
          minPrice: query.minPrice,
          maxPrice: query.maxPrice,
          formats: query.formats,
          publisherIds: query.publisherIds,
          authorIds: query.authorIds,
          inStock: query.inStockOnly,
          onSale: query.onSaleOnly,
          language: query.language,
          sort: query.sort,
          page: query.page - 1,
          size: query.size,
        },
      }),
      providesTags: ['Catalogue'],
    }),
  }),
});

export const { useGetCatalogueFiltersQuery, useSearchBooksQuery } = catalogueApi;

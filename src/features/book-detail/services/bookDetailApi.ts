import { baseApi } from '@/services/baseApi';
import type { Page } from '@/types/catalogue.types';
import type { BookDetail, RelatedBooks, Review } from '@/types/bookDetail.types';

// Backend: BookStoreBackend controllers/CatalogueController.java (book detail section)

export const REVIEW_PAGE_SIZE = 5;

const bookPath = (slug: string) => `/api/catalogue/books/${encodeURIComponent(slug)}`;

export const bookDetailApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Fails with status 404 when the book does not exist or is not for sale. */
    getBookDetail: build.query<BookDetail, string>({
      query: (slug) => bookPath(slug),
      providesTags: (_result, _error, slug) => [{ type: 'Book', id: slug }],
    }),

    getRelatedBooks: build.query<RelatedBooks, string>({
      query: (slug) => `${bookPath(slug)}/related`,
    }),

    /** Reviews page by page (0-based); fetchNextPage() appends the next one. */
    getBookReviews: build.infiniteQuery<Page<Review>, string, number>({
      infiniteQueryOptions: {
        initialPageParam: 0,
        getNextPageParam: (lastPage) =>
          lastPage.number + 1 < lastPage.totalPages ? lastPage.number + 1 : undefined,
      },
      query: ({ queryArg: slug, pageParam }) => ({
        url: `${bookPath(slug)}/reviews`,
        params: { page: pageParam, size: REVIEW_PAGE_SIZE },
      }),
      providesTags: (_result, _error, slug) => [{ type: 'Reviews', id: slug }],
    }),
  }),
});

export const { useGetBookDetailQuery, useGetRelatedBooksQuery, useGetBookReviewsInfiniteQuery } = bookDetailApi;

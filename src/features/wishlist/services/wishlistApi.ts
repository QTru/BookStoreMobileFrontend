import { baseApi } from '@/services/baseApi';
import type { BookSummary, Page } from '@/types/catalogue.types';

// Backend: controllers/WishlistController.java. Books (not editions) saved by the signed-in customer.
// Every query takes the account id, so another user signing in on this browser never reads these
// cache entries (the request itself sends the token from the store).

const WISHLIST = '/api/accounts/me/wishlist';
export const WISHLIST_PAGE_SIZE = 12;

export const wishlistApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Ids of every wishlisted book: tells the book page which heart is filled. */
    getWishlistIds: build.query<number[], number>({
      query: () => `${WISHLIST}/ids`,
      providesTags: ['Wishlist'],
    }),

    getWishlist: build.query<Page<BookSummary>, { accountId: number; page: number }>({
      query: ({ page }) => ({ url: WISHLIST, params: { page, size: WISHLIST_PAGE_SIZE } }),
      providesTags: ['Wishlist'],
    }),

    /** PUT adds, DELETE removes; both are idempotent. */
    setWishlisted: build.mutation<void, { bookId: number; wishlisted: boolean }>({
      query: ({ bookId, wishlisted }) => ({ url: `${WISHLIST}/${bookId}`, method: wishlisted ? 'PUT' : 'DELETE' }),
      invalidatesTags: ['Wishlist'],
    }),
  }),
});

export const { useGetWishlistIdsQuery, useGetWishlistQuery, useSetWishlistedMutation } = wishlistApi;

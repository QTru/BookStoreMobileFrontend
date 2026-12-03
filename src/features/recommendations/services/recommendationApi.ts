import { baseApi } from '@/services/baseApi';
import type { Recommendations } from '@/types/recommendation.types';

// Backend: controllers/RecommendationController.java. Open to guests; the token, when there is one, makes the list
// the account's own. Lists are not tagged: they are re-ranked from the visitor's latest activity, so the hooks ask
// again when the shelf mounts after a minute.

const RECOMMENDATIONS = '/api/recommendations';
export const FOR_YOU_LIMIT = 10;
export const SIMILAR_LIMIT = 8;

export const recommendationApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** The argument is the account id (0 for a guest): another user on this browser never reads this cache entry. */
    getRecommendedForYou: build.query<Recommendations, number>({
      query: () => ({ url: `${RECOMMENDATIONS}/for-you`, params: { limit: FOR_YOU_LIMIT } }),
    }),

    /** Books like the one with this slug. 404 when the book is not for sale. */
    getSimilarBooks: build.query<Recommendations, string>({
      query: (slug) => ({
        url: `${RECOMMENDATIONS}/books/${encodeURIComponent(slug)}/similar`,
        params: { limit: SIMILAR_LIMIT },
      }),
    }),
  }),
});

export const { useGetRecommendedForYouQuery, useGetSimilarBooksQuery } = recommendationApi;

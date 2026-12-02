import { baseApi } from '@/services/baseApi';
import type { LibraryItem } from '@/types/library.types';

// Backend: controllers/LibraryController.java. The files themselves are fetched in libraryFiles.ts.
// The query takes the account id, so another user signing in on this browser never reads this cache
// entry (the request itself sends the token from the store).

const LIBRARY = '/api/accounts/me/library';

export const libraryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getLibrary: build.query<LibraryItem[], number>({
      query: () => LIBRARY,
      providesTags: ['Library'],
    }),

    /** Where the reader stopped; not sent for a sample. */
    saveReadingProgress: build.mutation<void, { variantId: number; percent: number; position: string }>({
      query: ({ variantId, percent, position }) => ({
        url: `${LIBRARY}/${variantId}/progress`,
        method: 'PUT',
        data: { percent, position },
      }),
      invalidatesTags: ['Library'],
    }),
  }),
});

export const { useGetLibraryQuery, useSaveReadingProgressMutation } = libraryApi;

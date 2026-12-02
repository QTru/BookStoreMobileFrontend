import { baseApi } from '@/services/baseApi';
import type { AuthResponse, AuthUser, LoginRequest, RegisterRequest } from '@/types/auth.types';
import { loggedIn } from '../authSlice';

// Backend: BookStoreBackend controllers/AuthController.java

const session = (data: AuthResponse, remember: boolean) =>
  loggedIn({ token: data.token, expiresAt: data.expiresAt, user: data.account, remember });

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** On success the session goes into Redux (and from there into local / session storage). */
    login: build.mutation<AuthResponse, LoginRequest & { remember: boolean }>({
      query: ({ email, password }) => ({ url: '/api/auth/login', method: 'POST', data: { email, password } }),
      async onQueryStarted({ remember }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(session(data, remember));
        } catch {
          // The form shows the error from the mutation result.
        }
      },
    }),

    /** Creates a customer account and signs it in (remembered). */
    register: build.mutation<AuthResponse, RegisterRequest>({
      query: (body) => ({ url: '/api/auth/register', method: 'POST', data: body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(session(data, true));
        } catch {
          // The form shows the error from the mutation result.
        }
      },
    }),

    /**
     * The signed-in account. The token is the argument, so a different user never reads another
     * user's cached answer; the request itself sends the token from the store.
     */
    getMe: build.query<AuthUser, string>({
      query: () => '/api/auth/me',
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useLoginMutation, useRegisterMutation, useGetMeQuery } = authApi;

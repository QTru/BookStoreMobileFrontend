import { baseApi } from '@/services/baseApi';
import type { AuthResponse } from '@/types/auth.types';
import type {
  Address,
  AddressInput,
  ChangePasswordRequest,
  PasswordConfirmed,
  UpdateProfileRequest,
} from '@/types/account.types';
import type { RootState } from '@/store';
import { loggedIn } from '@/features/auth/authSlice';

// Backend: controllers/AccountController.java (/me, /me/password) and controllers/AddressController.java.

const ADDRESSES = '/api/accounts/me/addresses';

export const accountApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /**
     * The account id is the argument, so another user signing in on this browser never reads this
     * cache entry (the request itself sends the token from the store).
     */
    getAddresses: build.query<Address[], number>({
      query: () => ADDRESSES,
      providesTags: ['Address'],
    }),

    addAddress: build.mutation<Address, AddressInput & PasswordConfirmed>({
      query: (body) => ({ url: ADDRESSES, method: 'POST', data: body }),
      invalidatesTags: ['Address'],
    }),

    updateAddress: build.mutation<Address, AddressInput & PasswordConfirmed & { id: number }>({
      query: ({ id, ...body }) => ({ url: `${ADDRESSES}/${id}`, method: 'PUT', data: body }),
      invalidatesTags: ['Address'],
    }),

    /** Answers with the whole address book (the previous default changes as well). */
    setDefaultAddress: build.mutation<Address[], PasswordConfirmed & { id: number }>({
      query: ({ id, currentPassword }) => ({
        url: `${ADDRESSES}/${id}/default`,
        method: 'PUT',
        data: { currentPassword },
      }),
      invalidatesTags: ['Address'],
    }),

    /** Answers with the whole address book (deleting the default promotes another address). */
    deleteAddress: build.mutation<Address[], PasswordConfirmed & { id: number }>({
      query: ({ id, currentPassword }) => ({ url: `${ADDRESSES}/${id}`, method: 'DELETE', data: { currentPassword } }),
      invalidatesTags: ['Address'],
    }),

    /**
     * Name / email / phone. The server answers with a new token (the token names the email), which
     * replaces the session in the same storage ("Remember me" is kept).
     */
    updateProfile: build.mutation<AuthResponse, UpdateProfileRequest>({
      query: (body) => ({ url: '/api/accounts/me', method: 'PUT', data: body }),
      async onQueryStarted(_arg, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const { remember } = (getState() as RootState).auth;
          dispatch(loggedIn({ token: data.token, expiresAt: data.expiresAt, user: data.account, remember }));
        } catch {
          // The form shows the error.
        }
      },
    }),

    changePassword: build.mutation<void, ChangePasswordRequest>({
      query: (body) => ({ url: '/api/accounts/me/password', method: 'PUT', data: body }),
    }),
  }),
});

export const {
  useGetAddressesQuery,
  useAddAddressMutation,
  useUpdateAddressMutation,
  useSetDefaultAddressMutation,
  useDeleteAddressMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
} = accountApi;

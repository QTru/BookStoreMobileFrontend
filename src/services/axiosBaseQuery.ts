import type { SerializedError } from '@reduxjs/toolkit';
import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import type { AxiosRequestConfig } from 'axios';
import { logout } from '@/features/auth/authSlice';
import { showToast } from '@/store/slices/toastSlice';
import api, { toApiError, type QueryValue } from './api';

export interface AxiosQueryArgs {
  url: string;
  method?: AxiosRequestConfig['method'];
  params?: Record<string, QueryValue>;
  data?: unknown;
}

/** Plain (serializable) error object stored in the Redux cache. */
export interface QueryError {
  /** HTTP status, or 0 when the server could not be reached. */
  status: number;
  message: string;
  parameter?: string;
  /** The error's ProblemDetail body (plain JSON). */
  body?: unknown;
}

/** Mutation errors are QueryError, or SerializedError when something threw in the client. */
export function toQueryError(error: QueryError | SerializedError | undefined): QueryError | null {
  if (!error) return null;
  if ('status' in error && typeof error.status === 'number') return error as QueryError;
  return { status: 0, message: error.message ?? 'Something went wrong. Please try again.' };
}

const AUTH_FORM_URLS = ['/api/auth/login', '/api/auth/register'];

/**
 * RTK Query baseQuery that sends every request through the shared axios instance, with the
 * signed-in user's token as "Authorization: Bearer <token>" (stateless JWT, no cookies / CSRF).
 */
export const axiosBaseQuery =
  (): BaseQueryFn<AxiosQueryArgs | string, unknown, QueryError> =>
  async (args, { signal, getState, dispatch }) => {
    const { url, method = 'GET', params, data } = typeof args === 'string' ? { url: args } : args;
    const token = (getState() as { auth?: { token: string | null } }).auth?.token;
    try {
      // signal: RTK Query aborts the old request when the arguments change.
      const response = await api.request({
        url,
        method,
        params,
        data,
        signal,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      return { data: response.data };
    } catch (error) {
      const { status, message, parameter, body } = toApiError(error);
      // The token was rejected (expired, account disabled...): sign out instead of failing forever.
      if (status === 401 && token && !AUTH_FORM_URLS.includes(url)) {
        dispatch(logout());
        dispatch(
          showToast({
            tone: 'warning',
            message: 'Your session has expired. Please log in again.',
            action: { label: 'Log in', to: '/login' },
          }),
        );
      }
      return { error: { status, message, parameter, body } };
    }
  };

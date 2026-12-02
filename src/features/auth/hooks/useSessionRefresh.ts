import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectToken, userLoaded } from '../authSlice';
import { useGetMeQuery } from '../services/authApi';

/**
 * With a saved session, asks the server for the current account once per token: refreshes the
 * name in the header, and signs out (via the 401 handling in axiosBaseQuery) when the token is no
 * longer accepted, e.g. the account was disabled.
 */
export function useSessionRefresh() {
  const dispatch = useAppDispatch();
  const token = useAppSelector(selectToken);
  const { data } = useGetMeQuery(token ?? '', { skip: !token });

  useEffect(() => {
    if (data) dispatch(userLoaded(data));
  }, [data, dispatch]);
}

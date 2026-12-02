import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { selectUser } from '@/features/auth/authSlice';
import { useRequireAuth } from '@/features/auth/hooks/useRequireAuth';
import { toQueryError } from '@/services/axiosBaseQuery';
import { useGetWishlistIdsQuery, useSetWishlistedMutation } from '../services/wishlistApi';

/**
 * Heart state and toggle of one book. A guest who presses it goes to the login page (and comes
 * back to this page afterwards); a signed-in customer adds or removes the book and gets a toast.
 */
export function useWishlistToggle(bookId: number) {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  const requireAuth = useRequireAuth();
  const { data: ids } = useGetWishlistIdsQuery(user?.id ?? 0, { skip: !user });
  const [setWishlisted, { isLoading }] = useSetWishlistedMutation();

  const wishlisted = ids?.includes(bookId) ?? false;

  const toggle = async () => {
    if (!requireAuth()) return;
    const next = !wishlisted;
    try {
      await setWishlisted({ bookId, wishlisted: next }).unwrap();
      dispatch(
        showToast({
          message: next ? 'Added to your wishlist' : 'Removed from your wishlist',
          action: next ? { label: 'View', to: '/wishlist' } : undefined,
        }),
      );
    } catch (error) {
      const failure = toQueryError(error as Parameters<typeof toQueryError>[0]);
      dispatch(showToast({ message: failure?.message ?? 'Could not update your wishlist', tone: 'warning' }));
    }
  };

  return { wishlisted, toggle, isUpdating: isLoading };
}

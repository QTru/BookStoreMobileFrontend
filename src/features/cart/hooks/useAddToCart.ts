import { useCallback } from 'react';
import { useStore } from 'react-redux';
import { useAppDispatch } from '@/store/hooks';
import type { RootState } from '@/store';
import type { Variant } from '@/types/bookDetail.types';
import { showToast } from '@/store/slices/toastSlice';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { addItem, selectLineByVariant } from '../cartSlice';
import { maxQuantity } from '../cartRules';

/**
 * Adds an edition to the cart (clamped to its max) and confirms with a toast.
 * Returns the quantity of that edition now in the cart.
 */
export function useAddToCart() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();

  return useCallback(
    (variant: Variant, slug: string, title: string, quantity = 1) => {
      const max = maxQuantity(variant);
      const format = FORMAT_LABELS[variant.formatType];
      if (max === 0) {
        dispatch(showToast({ tone: 'warning', message: `${title} (${format}) is out of stock.` }));
        return selectLineByVariant(variant.id)(store.getState())?.quantity ?? 0;
      }
      const before = selectLineByVariant(variant.id)(store.getState())?.quantity ?? 0;
      dispatch(addItem({ variantId: variant.id, slug, quantity, max }));
      const after = selectLineByVariant(variant.id)(store.getState())?.quantity ?? 0;

      if (after - before < quantity) {
        dispatch(
          showToast({
            tone: 'warning',
            message:
              max === 1
                ? `${title} (${format}) is already in your cart.`
                : `Only ${max} of ${title} (${format}) can be ordered; your cart has ${after}.`,
            action: { label: 'View cart', to: '/cart' },
          }),
        );
      } else {
        dispatch(
          showToast({
            message: `Added: ${title} (${format}) × ${quantity}`,
            action: { label: 'View cart', to: '/cart' },
          }),
        );
      }
      return after;
    },
    [dispatch, store],
  );
}

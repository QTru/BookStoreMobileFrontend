import { useMemo } from 'react';
import { useAppDispatch } from '@/store/hooks';
import type { Variant } from '@/types/bookDetail.types';
import type { CartLine } from '@/types/cart.types';
import { showToast } from '@/store/slices/toastSlice';
import {
  changeVariant,
  clearCart,
  removeItem,
  restoreCart,
  restoreItem,
  setQuantity,
  type CartSnapshot,
} from '../cartSlice';
import { maxQuantity } from '../cartRules';

/** Cart page actions; removals and clearing can be undone from the toast. */
export function useCartActions() {
  const dispatch = useAppDispatch();

  return useMemo(() => {
    const remove = (line: CartLine, index: number, title: string) => {
      dispatch(removeItem(line.variantId));
      dispatch(
        showToast({
          message: `Removed ${title}`,
          action: { label: 'Undo', dispatch: restoreItem({ line, index }) },
        }),
      );
    };

    return {
      remove,
      /** 0 removes the line (with Undo), like "−" at quantity 1. */
      setQuantity: (line: CartLine, index: number, title: string, variant: Variant, quantity: number) => {
        if (quantity <= 0) remove(line, index, title);
        else dispatch(setQuantity({ variantId: line.variantId, quantity, max: maxQuantity(variant) }));
      },
      changeVariant: (line: CartLine, to: Variant) =>
        dispatch(changeVariant({ fromId: line.variantId, toId: to.id, max: maxQuantity(to) })),
      /** Empties the cart and drops the voucher; Undo brings both back. */
      clear: (previous: CartSnapshot) => {
        dispatch(clearCart());
        dispatch(
          showToast({
            message: 'Cart cleared',
            action: {
              label: 'Undo',
              dispatch: restoreCart({ lines: previous.lines, voucherCode: previous.voucherCode }),
            },
          }),
        );
      },
    };
  }, [dispatch]);
}

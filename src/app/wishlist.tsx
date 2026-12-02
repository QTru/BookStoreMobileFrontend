import Protected from '@/features/auth/components/Protected/Protected';
import Wishlist from '@/pages/Wishlist/Wishlist';

export default function WishlistRoute() {
  return (
    <Protected>
      <Wishlist />
    </Protected>
  );
}

import Protected from '@/features/auth/components/Protected/Protected';
import Checkout from '@/pages/Checkout/Checkout';

export default function CheckoutRoute() {
  return (
    <Protected>
      <Checkout />
    </Protected>
  );
}

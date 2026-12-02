import Protected from '@/features/auth/components/Protected/Protected';
import CheckoutPay from '@/pages/CheckoutPay/CheckoutPay';

export default function CheckoutPayRoute() {
  return (
    <Protected>
      <CheckoutPay />
    </Protected>
  );
}

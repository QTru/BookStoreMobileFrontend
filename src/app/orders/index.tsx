import Protected from '@/features/auth/components/Protected/Protected';
import Orders from '@/pages/Orders/Orders';

export default function OrdersRoute() {
  return (
    <Protected>
      <Orders />
    </Protected>
  );
}

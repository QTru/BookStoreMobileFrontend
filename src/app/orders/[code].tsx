import Protected from '@/features/auth/components/Protected/Protected';
import OrderDetail from '@/pages/OrderDetail/OrderDetail';

export default function OrderDetailRoute() {
  return (
    <Protected>
      <OrderDetail />
    </Protected>
  );
}

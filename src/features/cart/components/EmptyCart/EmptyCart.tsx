import { router } from 'expo-router';
import { ShoppingBag } from 'lucide-react-native';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import Button from '@/components/common/Button/Button';

export default function EmptyCart() {
  return (
    <EmptyState
      icon={ShoppingBag}
      title="Your cart is empty"
      text="Find something you'll love to read."
      action={<Button onPress={() => router.push('/catalogue')}>Browse the catalogue</Button>}
    />
  );
}

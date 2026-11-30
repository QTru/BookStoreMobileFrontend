import { Text, View, XStack } from 'tamagui';
import type { Variant } from '@/types/bookDetail.types';
import { LOW_STOCK_THRESHOLD, isDigital } from '../../bookDetailLabels';

export default function StockStatus({ variant }: { variant: Variant }) {
  let dot: 'emerald500' | 'red600' | 'amber500' = 'emerald500';
  let text: string;

  if (isDigital(variant)) {
    text = 'Digital – available instantly';
  } else if (!variant.inStock) {
    dot = 'red600';
    text = 'Out of stock – choose another format or check back later';
  } else if ((variant.availableQuantity ?? 0) <= LOW_STOCK_THRESHOLD) {
    dot = 'amber500';
    text = `Only ${variant.availableQuantity} left`;
  } else {
    text = `In stock (${variant.availableQuantity} available)`;
  }

  return (
    <XStack items="center" gap={8}>
      <View w={10} h={10} rounded={5} bg={dot} />
      <Text flex={1} fontSize={14} color="charcoal" text="left">
        {text}
      </Text>
    </XStack>
  );
}

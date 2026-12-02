import { Text, View } from 'react-native';
import type { Variant } from '@/types/bookDetail.types';
import { colors } from '@/styles/colors';
import { LOW_STOCK_THRESHOLD, isDigital } from '../../bookDetailLabels';

export default function StockStatus({ variant }: { variant: Variant }) {
  let dot: string = colors.emerald500;
  let text: string;

  if (isDigital(variant)) {
    text = 'Digital – available instantly';
  } else if (!variant.inStock) {
    dot = colors.red600;
    text = 'Out of stock – choose another format or check back later';
  } else if ((variant.availableQuantity ?? 0) <= LOW_STOCK_THRESHOLD) {
    dot = colors.amber500;
    text = `Only ${variant.availableQuantity} left`;
  } else {
    text = `In stock (${variant.availableQuantity} available)`;
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dot }} />
      <Text style={{ flex: 1, fontSize: 14, color: colors.charcoal }}>{text}</Text>
    </View>
  );
}

import { Pressable, Text, View } from 'react-native';
import type { Variant } from '@/types/bookDetail.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { colors } from '@/styles/colors';

interface VariantSelectorProps {
  variants: Variant[];
  selectedId: number;
  onSelect: (variant: Variant) => void;
}

/** One button per edition with its price; out-of-stock editions stay selectable (to see details). */
export default function VariantSelector({ variants, selectedId, onSelect }: VariantSelectorProps) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>Format</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {variants.map((variant) => {
          const selected = variant.id === selectedId;
          return (
            <Pressable
              key={variant.id}
              onPress={() => onSelect(variant)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={{
                minWidth: 104,
                borderRadius: 8,
                borderWidth: 2,
                borderColor: selected ? colors.forest : colors.charcoal10,
                backgroundColor: selected ? colors.forest05 : colors.white,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{FORMAT_LABELS[variant.formatType]}</Text>
              <Text style={{ fontSize: 14, color: colors.accent }}>{formatCurrency(variant.salePrice)}</Text>
              {!variant.inStock && <Text style={{ fontSize: 12, color: colors.red600 }}>Out of stock</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

import { Text, View, XStack, YStack } from 'tamagui';
import type { Variant } from '@/types/bookDetail.types';
import { formatCurrency } from '@/utils/formatCurrency';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import PressableScale from '@/components/common/PressableScale/PressableScale';

interface VariantSelectorProps {
  variants: Variant[];
  selectedId: number;
  onSelect: (variant: Variant) => void;
}

/** One button per edition with its price; out-of-stock editions stay selectable (to see details). */
export default function VariantSelector({ variants, selectedId, onSelect }: VariantSelectorProps) {
  return (
    <YStack gap={8}>
      <Text fontSize={14} fontWeight="600" color="charcoal">
        Format
      </Text>
      <XStack role={'radiogroup' as never} flexWrap="wrap" gap={8}>
        {variants.map((variant) => {
          const selected = variant.id === selectedId;
          return (
            <PressableScale
              key={variant.id}
              onPress={() => onSelect(variant)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <View
                minW={104}
                rounded={8}
                borderWidth={2}
                borderColor={selected ? 'forest' : 'charcoal10'}
                bg={selected ? 'forest05' : 'white'}
                px={12}
                py={8}
              >
                <Text fontSize={14} fontWeight="600" color="charcoal" text="left">
                  {FORMAT_LABELS[variant.formatType]}
                </Text>
                <Text fontSize={14} color="accent" text="left">
                  {formatCurrency(variant.salePrice)}
                </Text>
                {!variant.inStock && (
                  <Text fontSize={12} color="red600" text="left">
                    Out of stock
                  </Text>
                )}
              </View>
            </PressableScale>
          );
        })}
      </XStack>
    </YStack>
  );
}

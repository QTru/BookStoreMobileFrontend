import { Pressable } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import BookCover from '@/components/common/BookCover/BookCover';
import FormField from '@/components/common/FormField/FormField';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { calculatedCost } from '@/features/admin/receiptMath';
import { colors } from '@/styles/colors';
import { formatCurrencyExact } from '@/utils/formatCurrency';
import { unitCostOf, type EditLine } from './receiptLines';

type Field = 'quantity' | 'cover' | 'discount' | 'cost';

/** The edition lines of a receipt being edited, one card each: quantity, prices and the unit cost are fields. */
export default function ReceiptLinesTable({
  lines,
  errors,
  busy,
  onChange,
  onRemove,
}: {
  lines: EditLine[];
  /** Field errors keyed "<variantId>.<field>". */
  errors: Record<string, string>;
  busy: boolean;
  onChange: (variantId: number, change: Partial<EditLine>) => void;
  onRemove: (variantId: number) => void;
}) {
  const field = (line: EditLine, key: Field, label: string, integer = false) => {
    // An untouched unit cost shows what the cover price and discount work out to.
    const value = key === 'cost' && !line.manual ? calculatedCost(line.cover, line.discount) : line[key];
    return (
      <View flex={1}>
        <FormField
          label={label}
          accessibilityLabel={`${label}: ${line.title}, ${line.sku}`}
          keyboardType={integer ? 'number-pad' : 'decimal-pad'}
          value={Number.isFinite(Number(value)) ? String(value) : ''}
          editable={!busy}
          error={errors[`${line.variantId}.${key}`]}
          onChangeText={(text) =>
            onChange(line.variantId, { [key]: text.replace(',', '.'), ...(key === 'cost' ? { manual: true } : {}) })
          }
        />
      </View>
    );
  };

  return (
    <YStack gap={12}>
      {lines.map((line) => (
        <YStack key={line.variantId} gap={12} rounded={10} borderWidth={1} borderColor="charcoal10" bg="white" p={12}>
          <XStack items="flex-start" gap={12}>
            <BookCover src={line.coverImageUrl} title={line.title} iconSize={14} style={{ width: 40, borderRadius: 4 }} />
            <YStack flex={1}>
              <Text fontSize={14} fontWeight="700" color="charcoal" text="left">
                {line.title}
              </Text>
              <Text fontSize={12} color="charcoal60" text="left">
                {line.sku} · {FORMAT_LABELS[line.format]}
              </Text>
              <Text fontSize={12} color="charcoal60" text="left">
                In stock: {line.stock.toLocaleString()}
              </Text>
            </YStack>
            <Pressable
              onPress={() => onRemove(line.variantId)}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${line.title}, ${line.sku}`}
              hitSlop={8}
              style={{ padding: 4, opacity: busy ? 0.4 : 1 }}
            >
              <Trash2 size={18} color={colors.red600} />
            </Pressable>
          </XStack>

          <XStack gap={10}>
            {field(line, 'quantity', 'Qty', true)}
            {field(line, 'discount', 'Discount %')}
          </XStack>
          <XStack gap={10}>
            {field(line, 'cover', 'Cover price')}
            {field(line, 'cost', 'Unit cost')}
          </XStack>
          {line.manual && (
            <Pressable
              disabled={busy}
              onPress={() => onChange(line.variantId, { manual: false, cost: '' })}
              accessibilityRole="button"
              hitSlop={8}
              style={{ alignSelf: 'flex-start' }}
            >
              <Text fontSize={13} fontWeight="600" color="forest" textDecorationLine="underline">
                Use calculated cost
              </Text>
            </Pressable>
          )}
          <XStack justify="space-between" borderTopWidth={1} borderTopColor="charcoal10" pt={8}>
            <Text fontSize={14} color="charcoal60">
              Amount
            </Text>
            <Text fontSize={14} fontWeight="700" color="charcoal">
              {formatCurrencyExact((unitCostOf(line) || 0) * (Number(line.quantity) || 0))}
            </Text>
          </XStack>
        </YStack>
      ))}
    </YStack>
  );
}

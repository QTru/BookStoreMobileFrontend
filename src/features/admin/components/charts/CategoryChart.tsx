import { Text, View, XStack, YStack } from 'tamagui';
import { formatCurrency } from '@/utils/formatCurrency';
import type { AdminStats } from '@/types/admin.types';
import { CATEGORY_COLORS } from './chartTheme';
import { ChartEmpty } from './ChartTooltip';
import GrowBar from './GrowBar';

type Row = AdminStats['byCategory'][number];

/** Sales by top-level category (sub-categories included), one horizontal bar each, biggest first. */
export default function CategoryChart({ rows }: { rows: Row[] }) {
  if (rows.length === 0) return <ChartEmpty />;
  const max = Math.max(1, ...rows.map((r) => r.amount));
  return (
    <YStack gap={12} aria-label="Sales by category">
      {rows.map((r, i) => (
        <YStack key={r.categoryId} gap={4}>
          <XStack justify="space-between" gap={12}>
            <Text numberOfLines={1} flex={1} text="left" fontSize={14} fontWeight="600" color="charcoal">
              {r.name}
            </Text>
            <Text fontSize={14} fontWeight="700" color="charcoal">
              {formatCurrency(r.amount)}
            </Text>
          </XStack>
          <XStack items="center" gap={8}>
            <View flex={1}>
              <GrowBar pct={(r.amount / max) * 100} color={CATEGORY_COLORS[i % CATEGORY_COLORS.length]!} height={10} delay={i * 60} />
            </View>
            <Text fontSize={12} color="charcoal50">
              {r.quantity} copies
            </Text>
          </XStack>
        </YStack>
      ))}
    </YStack>
  );
}

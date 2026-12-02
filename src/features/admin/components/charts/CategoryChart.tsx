import { Text, View } from 'react-native';
import { formatCurrency } from '@/utils/formatCurrency';
import type { AdminStats } from '@/types/admin.types';
import { CATEGORY_COLORS } from './chartTheme';
import { ChartEmpty } from './ChartTooltip';
import { colors } from '@/styles/colors';

type Row = AdminStats['byCategory'][number];

/** Sales by top-level category (sub-categories included), one horizontal bar each, biggest first. */
export default function CategoryChart({ rows }: { rows: Row[] }) {
  if (rows.length === 0) return <ChartEmpty />;
  const max = Math.max(1, ...rows.map((r) => r.amount));
  return (
    <View style={{ gap: 12 }} accessibilityLabel="Sales by category">
      {rows.map((r, i) => (
        <View key={r.categoryId} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
              {r.name}
            </Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>{formatCurrency(r.amount)}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1, height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.charcoal10 }}>
              <View style={{ width: `${(r.amount / max) * 100}%`, height: '100%', borderRadius: 5, backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
            </View>
            <Text style={{ fontSize: 12, color: colors.charcoal50 }}>{r.quantity} copies</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChartEmpty } from './ChartTooltip';
import { CHART } from './chartTheme';
import { colors } from '@/styles/colors';

export interface RankedItem {
  key: string | number;
  label: string;
  /** Second line under the label. */
  detail?: string;
  value: number;
  /** The figure written at the end of the bar. */
  display: string;
  /** Route path to open when the row is tapped (e.g. '/admin/products/12'). */
  to?: string;
}

/**
 * A ranking drawn as bars: long names (book titles) get a full line each, which a chart axis could not give them,
 * and every row can link to its page.
 */
export default function RankedList({ items, color = CHART.revenue }: { items: RankedItem[]; color?: string }) {
  if (items.length === 0) return <ChartEmpty />;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View style={{ gap: 12 }}>
      {items.map((item, index) => {
        const body = (
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Text style={{ width: 16, textAlign: 'right', fontSize: 12, color: colors.charcoal50 }}>{index + 1}</Text>
                <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
                  {item.label}
                </Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>{item.display}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 24 }}>
              <View style={{ flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.charcoal10 }}>
                <View style={{ width: `${(item.value / max) * 100}%`, height: '100%', borderRadius: 4, backgroundColor: color }} />
              </View>
              {item.detail ? <Text style={{ fontSize: 12, color: colors.charcoal50 }}>{item.detail}</Text> : null}
            </View>
          </View>
        );
        return item.to ? (
          <Pressable key={item.key} onPress={() => router.push(item.to as never)} accessibilityRole="link" accessibilityLabel={`${item.label}, ${item.display}`}>
            {body}
          </Pressable>
        ) : (
          <View key={item.key}>{body}</View>
        );
      })}
    </View>
  );
}

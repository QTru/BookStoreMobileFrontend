import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { colors } from '@/styles/colors';

export interface TooltipRow {
  label: string;
  value: ReactNode;
  color?: string;
}

/** The small card that describes a chart point (there is no hover on a phone: charts show it under the chart when a point is tapped). */
export function ChartTooltip({ title, rows }: { title?: ReactNode; rows: TooltipRow[] }) {
  return (
    <View style={{ borderRadius: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, paddingHorizontal: 12, paddingVertical: 8, gap: 4 }}>
      {title ? <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>{title}</Text> : null}
      {rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {r.color ? <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: r.color }} /> : null}
            <Text style={{ fontSize: 13, color: colors.charcoal70 }}>{r.label}</Text>
          </View>
          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.charcoal }}>{r.value}</Text>
        </View>
      ))}
    </View>
  );
}

/** Shown in place of a chart when the period has nothing to draw. */
export function ChartEmpty({ children = 'No data in this period.' }: { children?: ReactNode }) {
  return (
    <View style={{ height: 120, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 14, color: colors.charcoal50 }}>{children}</Text>
    </View>
  );
}

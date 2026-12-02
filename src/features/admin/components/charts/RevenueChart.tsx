import { useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Line, Circle, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { formatCurrency } from '@/utils/formatCurrency';
import { pointLabel, pointTitle } from '@/features/admin/dashboard/period';
import type { StatsBucket, StatsPoint } from '@/types/admin.types';
import { CHART, compactNumber } from './chartTheme';
import { ChartEmpty, ChartTooltip } from './ChartTooltip';
import { colors } from '@/styles/colors';

type Metric = 'revenue' | 'profit';

const METRICS: { key: Metric; label: string; color: string }[] = [
  { key: 'revenue', label: 'Revenue', color: CHART.revenue },
  { key: 'profit', label: 'Gross profit', color: CHART.profit },
];

const HEIGHT = 220;
const PAD = { top: 10, right: 6, bottom: 22, left: 44 };

/** A "nice" axis maximum: 1, 2, 2.5, 5 or 10 times a power of ten. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const f = value / exp;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * exp;
}

/**
 * Money over time as a line (revenue or gross profit, switchable) with the number of orders placed as faint bars
 * behind it. Tap the chart to read a point's figures under it. Same props as the web chart.
 */
export default function RevenueChart({ points, bucket }: { points: StatsPoint[]; bucket: StatsBucket }) {
  const [metric, setMetric] = useState<Metric>('revenue');
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const active = METRICS.find((m) => m.key === metric)!;
  const empty = points.every((p) => p.revenue === 0 && p.profit === 0 && p.orders === 0);

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.floor(e.nativeEvent.layout.width));
  const plotW = Math.max(width - PAD.left - PAD.right, 1);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const n = points.length;
  const step = plotW / Math.max(n, 1);
  const x = (i: number) => PAD.left + step * (i + 0.5);

  const moneyMax = niceMax(Math.max(...points.map((p) => p[metric]), 0));
  const ordersMax = Math.max(Math.ceil(Math.max(...points.map((p) => p.orders), 0)), 1);
  const yMoney = (v: number) => PAD.top + plotH - (v / moneyMax) * plotH;
  const yOrders = (v: number) => PAD.top + plotH - (v / ordersMax) * plotH;
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(Math.floor(plotW / 52), 1)));
  const safePicked = picked !== null && picked < n ? picked : null;
  const pickedPoint = safePicked !== null ? points[safePicked]! : null;

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        {METRICS.map((m) => {
          const on = metric === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => setMetric(m.key)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: on ? colors.forest40 : colors.charcoal10, backgroundColor: on ? colors.forest05 : 'transparent' }}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: m.color }} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: on ? colors.charcoal : colors.charcoal60 }}>{m.label}</Text>
            </Pressable>
          );
        })}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
          <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: CHART.orders }} />
          <Text style={{ fontSize: 13, color: colors.charcoal60 }}>Orders placed</Text>
        </View>
      </View>

      {empty ? (
        <ChartEmpty />
      ) : (
        <>
          <View onLayout={onLayout} style={{ height: HEIGHT }} accessible accessibilityRole="image" accessibilityLabel={`${active.label} and orders over time`}>
            {width > 0 && (
              <Pressable
                onPress={(e) => setPicked(Math.min(Math.max(Math.floor((e.nativeEvent.locationX - PAD.left) / step), 0), n - 1))}
                style={{ width, height: HEIGHT }}
              >
                <Svg width={width} height={HEIGHT}>
                  {[0, 0.5, 1].map((t) => (
                    <Line key={t} x1={PAD.left} x2={width - PAD.right} y1={yMoney(moneyMax * t)} y2={yMoney(moneyMax * t)} stroke={CHART.grid} strokeWidth={1} />
                  ))}
                  {[0, 0.5, 1].map((t) => (
                    <SvgText key={`l${t}`} x={PAD.left - 6} y={yMoney(moneyMax * t) + 4} fontSize={11} fill={CHART.axis} textAnchor="end">
                      {compactNumber(moneyMax * t)}
                    </SvgText>
                  ))}
                  {points.map((p, i) => {
                    const h = (p.orders / ordersMax) * plotH;
                    const w = Math.min(Math.max(step * 0.6, 2), 22);
                    return h > 0 ? <Rect key={`b${p.at}`} x={x(i) - w / 2} y={yOrders(p.orders)} width={w} height={h} rx={2} fill={CHART.orders} fillOpacity={safePicked === i ? 0.6 : 0.35} /> : null;
                  })}
                  {safePicked !== null && <Line x1={x(safePicked)} x2={x(safePicked)} y1={PAD.top} y2={PAD.top + plotH} stroke={colors.charcoal20} strokeWidth={1} />}
                  <Polyline points={points.map((p, i) => `${x(i)},${yMoney(p[metric])}`).join(' ')} fill="none" stroke={active.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
                  {n <= 31 && points.map((p, i) => <Circle key={`d${p.at}`} cx={x(i)} cy={yMoney(p[metric])} r={safePicked === i ? 5 : 3} fill={active.color} />)}
                  {n > 31 && safePicked !== null && <Circle cx={x(safePicked)} cy={yMoney(points[safePicked]![metric])} r={5} fill={active.color} />}
                  {points.map((p, i) =>
                    i % labelEvery === 0 ? (
                      <SvgText key={`x${p.at}`} x={x(i)} y={HEIGHT - 6} fontSize={11} fill={CHART.axis} textAnchor="middle">
                        {pointLabel(p.at, bucket)}
                      </SvgText>
                    ) : null,
                  )}
                </Svg>
              </Pressable>
            )}
          </View>
          {pickedPoint ? (
            <ChartTooltip
              title={pointTitle(pickedPoint.at, bucket)}
              rows={[
                { label: active.label, value: formatCurrency(pickedPoint[metric]), color: active.color },
                { label: 'Orders placed', value: pickedPoint.orders, color: CHART.orders },
              ]}
            />
          ) : (
            <Text style={{ fontSize: 12, color: colors.charcoal50, textAlign: 'center' }}>Tap the chart to see the figures of a point.</Text>
          )}
        </>
      )}
    </View>
  );
}

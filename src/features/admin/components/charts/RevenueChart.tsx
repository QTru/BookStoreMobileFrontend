import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Line, Circle, G, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { Text, View, XStack, YStack } from 'tamagui';
import PressableScale from '@/components/common/PressableScale/PressableScale';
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

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedG = Animated.createAnimatedComponent(G);

/** A "nice" axis maximum: 1, 2, 2.5, 5 or 10 times a power of ten. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const f = value / exp;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * exp;
}

/** An orders bar that grows up from the axis while `progress` goes 0 to 1. */
function Bar({ x, w, bottom, h, opacity, progress }: { x: number; w: number; bottom: number; h: number; opacity: number; progress: SharedValue<number> }) {
  const animatedProps = useAnimatedProps(() => ({ y: bottom - h * progress.value, height: h * progress.value }));
  return <AnimatedRect x={x} width={w} rx={2} fill={CHART.orders} fillOpacity={opacity} animatedProps={animatedProps} />;
}

/** The line, drawn from left to right while `progress` goes 0 to 1. */
function DrawnLine({ coords, color, progress }: { coords: { x: number; y: number }[]; color: string; progress: SharedValue<number> }) {
  let length = 0;
  for (let i = 1; i < coords.length; i++) length += Math.hypot(coords[i]!.x - coords[i - 1]!.x, coords[i]!.y - coords[i - 1]!.y);
  const animatedProps = useAnimatedProps(() => ({
    strokeDasharray: [length + 1, length + 1],
    strokeDashoffset: (length + 1) * (1 - progress.value),
  }));
  return (
    <AnimatedPolyline
      points={coords.map((c) => `${c.x},${c.y}`).join(' ')}
      fill="none"
      stroke={color}
      strokeWidth={2.5}
      strokeLinejoin="round"
      strokeLinecap="round"
      animatedProps={animatedProps}
    />
  );
}

/** Dots that fade in once the line has been drawn. */
function FadingGroup({ progress, children }: { progress: SharedValue<number>; children: ReactNode }) {
  const animatedProps = useAnimatedProps(() => ({ opacity: Math.max(0, (progress.value - 0.6) / 0.4) }));
  return <AnimatedG animatedProps={animatedProps}>{children}</AnimatedG>;
}

/**
 * Money over time as a line (revenue or gross profit, switchable) with the number of orders placed as faint bars
 * behind it. Tap the chart to read a point's figures under it. Same props as the web chart. The bars grow and the
 * line draws itself once when the chart first appears.
 */
export default function RevenueChart({ points, bucket }: { points: StatsPoint[]; bucket: StatsBucket }) {
  const [metric, setMetric] = useState<Metric>('revenue');
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [progress]);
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
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(Math.floor(plotW / 52), 1)));
  const safePicked = picked !== null && picked < n ? picked : null;
  const pickedPoint = safePicked !== null ? points[safePicked]! : null;
  const baseline = PAD.top + plotH;

  return (
    <YStack gap={10}>
      <XStack flexWrap="wrap" items="center" gap={6}>
        {METRICS.map((m) => {
          const on = metric === m.key;
          return (
            <PressableScale
              key={m.key}
              onPress={() => setMetric(m.key)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              pressedScale={0.95}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderWidth: 1,
                borderColor: on ? colors.forest40 : colors.charcoal10,
                backgroundColor: on ? colors.forest05 : 'transparent',
              }}
            >
              <View w={10} h={10} rounded={5} bg={m.color as never} />
              <Text fontSize={14} fontWeight="600" color={on ? 'charcoal' : 'charcoal60'}>
                {m.label}
              </Text>
            </PressableScale>
          );
        })}
        <XStack items="center" gap={6} ml="auto">
          <View w={10} h={10} rounded={2} bg={CHART.orders as never} />
          <Text fontSize={13} color="charcoal60">
            Orders placed
          </Text>
        </XStack>
      </XStack>

      {empty ? (
        <ChartEmpty />
      ) : (
        <>
          <View onLayout={onLayout} h={HEIGHT} role="img" aria-label={`${active.label} and orders over time`}>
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
                    return h > 0 ? (
                      <Bar key={`b${p.at}`} x={x(i) - w / 2} w={w} bottom={baseline} h={h} opacity={safePicked === i ? 0.6 : 0.35} progress={progress} />
                    ) : null;
                  })}
                  {safePicked !== null && <Line x1={x(safePicked)} x2={x(safePicked)} y1={PAD.top} y2={baseline} stroke={colors.charcoal20} strokeWidth={1} />}
                  <DrawnLine coords={points.map((p, i) => ({ x: x(i), y: yMoney(p[metric]) }))} color={active.color} progress={progress} />
                  <FadingGroup progress={progress}>
                    {n <= 31 && points.map((p, i) => <Circle key={`d${p.at}`} cx={x(i)} cy={yMoney(p[metric])} r={safePicked === i ? 5 : 3} fill={active.color} />)}
                  </FadingGroup>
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
            <Text fontSize={12} color="charcoal50" text="center">
              Tap the chart to see the figures of a point.
            </Text>
          )}
        </>
      )}
    </YStack>
  );
}

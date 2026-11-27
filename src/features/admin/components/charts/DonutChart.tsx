import { useEffect, useState, type ReactNode } from 'react';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { Text, View, XStack, YStack } from 'tamagui';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { ChartEmpty } from './ChartTooltip';
import { colors } from '@/styles/colors';

export interface Slice {
  key: string;
  label: string;
  value: number;
  color: string;
  /** Route path opened when the legend entry is tapped (optional). */
  to?: string;
}

const SIZE = 176;
const STROKE = 28;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** One ring segment; `progress` (0 to 1) sweeps every segment in from 12 o'clock. */
function Arc({ color, dash, offset, opacity, progress }: { color: string; dash: number; offset: number; opacity: number; progress: SharedValue<number> }) {
  const animatedProps = useAnimatedProps(() => ({
    strokeDasharray: [dash * progress.value, CIRC],
    strokeDashoffset: -offset * progress.value,
  }));
  return (
    <AnimatedCircle
      cx={SIZE / 2}
      cy={SIZE / 2}
      r={R}
      fill="none"
      stroke={color}
      strokeWidth={STROKE}
      strokeOpacity={opacity}
      rotation={-90}
      origin={`${SIZE / 2}, ${SIZE / 2}`}
      animatedProps={animatedProps}
    />
  );
}

/**
 * A donut with its legend under it. The legend names every slice with its figure and share (colour is never the only
 * clue); tapping an entry highlights its slice, and opens its page when it has a `to`.
 * Slices start at 12 o'clock and run clockwise from largest to smallest, matching the legend. The ring sweeps in once.
 */
export default function DonutChart({
  slices,
  format,
  centre,
  ariaLabel,
}: {
  slices: Slice[];
  /** How a slice value is written in the legend. */
  format: (value: number) => string;
  /** Content of the hole (e.g. the total): Text nodes. */
  centre?: ReactNode;
  /** Kept for parity with the web (screen-reader unit); unused on mobile. */
  unit?: string;
  /** Accessible description of the chart. */
  ariaLabel: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }));
  }, [progress]);

  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) return <ChartEmpty />;
  // Sort a copy: keep each slice's colour / link and leave the caller's data untouched.
  const ordered = [...slices].sort((a, b) => b.value - a.value);
  const drawn = ordered.filter((s) => s.value > 0);
  const active = drawn.some((s) => s.key === selected) ? selected : null;
  const gap = drawn.length > 1 ? 2 : 0;

  const arcs = drawn.map((s, i) => {
    const length = (s.value / total) * CIRC;
    const before = drawn.slice(0, i).reduce((sum, d) => sum + (d.value / total) * CIRC, 0);
    return { slice: s, dash: Math.max(length - gap, 0.5), offset: before };
  });

  return (
    <YStack items="center" gap={16}>
      <View w={SIZE} h={SIZE} items="center" justify="center" role="img" aria-label={ariaLabel}>
        <Svg width={SIZE} height={SIZE}>
          {arcs.map(({ slice, dash, offset }) => (
            <Arc
              key={slice.key}
              color={slice.color}
              dash={dash}
              offset={offset}
              opacity={active !== null && active !== slice.key ? 0.3 : 1}
              progress={progress}
            />
          ))}
        </Svg>
        {centre ? (
          <YStack pointerEvents="none" position="absolute" items="center" justify="center" maxW={SIZE - STROKE * 2 - 8}>
            {centre}
          </YStack>
        ) : null}
      </View>
      <YStack self="stretch" gap={4}>
        {ordered.map((s) => {
          const highlighted = active === s.key;
          return (
            <PressableScale
              key={s.key}
              onPress={() => (s.to ? router.push(s.to as never) : setSelected(highlighted ? null : s.key))}
              onLongPress={() => setSelected(highlighted ? null : s.key)}
              accessibilityRole={s.to ? 'link' : 'button'}
              accessibilityLabel={`${s.label}: ${format(s.value)}, ${((s.value / total) * 100).toFixed(1)}%`}
              pressedScale={0.98}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                borderRadius: 8,
                paddingHorizontal: 8,
                paddingVertical: 6,
                backgroundColor: highlighted ? colors.forest10 : 'transparent',
              }}
            >
              <View w={12} h={12} rounded={3} bg={s.color as never} />
              <Text numberOfLines={1} flex={1} text="left" fontSize={14} color={highlighted ? 'forest' : 'charcoal70'}>
                {s.label}
              </Text>
              <XStack items="center">
                <Text fontSize={13} fontWeight="700" color="charcoal">
                  {format(s.value)}
                </Text>
                <Text fontSize={13} color="charcoal60">
                  {' '}
                  · {((s.value / total) * 100).toFixed(1)}%
                </Text>
              </XStack>
            </PressableScale>
          );
        })}
      </YStack>
    </YStack>
  );
}

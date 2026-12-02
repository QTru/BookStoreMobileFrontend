import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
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

/**
 * A donut with its legend under it. The legend names every slice with its figure and share (colour is never the only
 * clue); tapping an entry highlights its slice, and opens its page when it has a `to`.
 * Slices start at 12 o'clock and run clockwise from largest to smallest, matching the legend.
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
    <View style={{ alignItems: 'center', gap: 16 }}>
      <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityRole="image" accessibilityLabel={ariaLabel}>
        <Svg width={SIZE} height={SIZE}>
          {arcs.map(({ slice, dash, offset: o }) => (
            <Circle
              key={slice.key}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              stroke={slice.color}
              strokeWidth={STROKE}
              strokeOpacity={active !== null && active !== slice.key ? 0.3 : 1}
              strokeDasharray={`${dash} ${CIRC - dash}`}
              strokeDashoffset={-o}
              rotation={-90}
              origin={`${SIZE / 2}, ${SIZE / 2}`}
            />
          ))}
        </Svg>
        {centre ? (
          <View pointerEvents="none" style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center', maxWidth: SIZE - STROKE * 2 - 8 }}>
            {centre}
          </View>
        ) : null}
      </View>
      <View style={{ alignSelf: 'stretch', gap: 4 }}>
        {ordered.map((s) => {
          const highlighted = active === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => (s.to ? router.push(s.to as never) : setSelected(highlighted ? null : s.key))}
              onLongPress={() => setSelected(highlighted ? null : s.key)}
              accessibilityRole={s.to ? 'link' : 'button'}
              accessibilityLabel={`${s.label}: ${format(s.value)}, ${((s.value / total) * 100).toFixed(1)}%`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: highlighted ? colors.forest10 : 'transparent' }}
            >
              <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: s.color }} />
              <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, color: highlighted ? colors.forest : colors.charcoal70 }}>
                {s.label}
              </Text>
              <Text style={{ fontSize: 13, color: colors.charcoal60 }}>
                <Text style={{ fontWeight: '700', color: colors.charcoal }}>{format(s.value)}</Text> · {((s.value / total) * 100).toFixed(1)}%
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

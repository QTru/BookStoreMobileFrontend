import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from 'lucide-react-native';
import { colors } from '@/styles/colors';

/** Change against the previous period: null when there is nothing to compare with. */
function change(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

function Delta({ current, previous }: { current: number; previous: number }) {
  const pct = change(current, previous);
  if (pct === null) return <Text style={{ marginTop: 4, fontSize: 12, color: colors.charcoal50 }}>New · none before</Text>;
  // one decimal for small changes, whole numbers for big ones
  const rounded = Math.abs(pct) >= 100 ? Math.round(pct) : Math.round(pct * 10) / 10;
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  const tone = rounded > 0 ? colors.forest : rounded < 0 ? colors.red600 : colors.charcoal50;
  return (
    <View style={{ marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <Icon size={14} color={tone} />
      <Text style={{ fontSize: 12, fontWeight: '600', color: tone }}>
        {Math.abs(rounded).toLocaleString('en')}%<Text style={{ fontWeight: '400', color: colors.charcoal50 }}> vs before</Text>
      </Text>
    </View>
  );
}

/**
 * A figure with its label, optionally compared with the previous period, optionally a link (route path, e.g.
 * '/admin/orders'). It fills its parent (flex: 1): put two in a row View with `gap` for a 2-column grid.
 */
export default function StatCard({
  icon: Icon,
  label,
  value,
  to,
  color = colors.forest,
  compare,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  /** Route to open when tapped. */
  to?: string;
  /** Icon colour (default forest). */
  color?: string;
  /** `hint` is kept for parity with the web (its tooltip); not shown on mobile. */
  compare?: { current: number; previous: number; hint: string };
}) {
  const body = (
    <>
      <Icon size={20} color={color} />
      <Text style={{ marginTop: 8, fontSize: 22, fontWeight: '700', color: colors.charcoal }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{label}</Text>
      {compare && <Delta current={compare.current} previous={compare.previous} />}
    </>
  );
  const box = { flex: 1, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 14 } as const;
  return to ? (
    <Pressable onPress={() => router.push(to as never)} accessibilityRole="link" accessibilityLabel={`${label}: ${value}`} style={box}>
      {body}
    </Pressable>
  ) : (
    <View style={box}>{body}</View>
  );
}

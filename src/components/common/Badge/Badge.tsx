import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { colors } from '@/styles/colors';

export type BadgeTone = 'forest' | 'accent' | 'neutral' | 'green' | 'red' | 'amber';

const TONES: Record<BadgeTone, { bg: string; fg: string }> = {
  forest: { bg: colors.forest, fg: colors.paper },
  accent: { bg: colors.accent, fg: colors.white },
  neutral: { bg: colors.charcoal10, fg: colors.charcoal70 },
  green: { bg: colors.green50, fg: colors.green700 },
  red: { bg: colors.red50, fg: colors.red700 },
  amber: { bg: '#fffbeb', fg: '#b45309' },
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  /** Icon element before the label. */
  icon?: ReactNode;
}

/** Small rounded pill for statuses and counts. */
export default function Badge({ children, tone = 'neutral', icon }: BadgeProps) {
  const t = TONES[tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 4,
        borderRadius: 999,
        backgroundColor: t.bg,
        paddingHorizontal: 8,
        paddingVertical: 2,
      }}
    >
      {icon}
      {typeof children === 'string' ? (
        <Text style={{ fontSize: 12, fontWeight: '600', color: t.fg }}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );
}

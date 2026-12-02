import type { ReactNode } from 'react';
import { Text, XStack } from 'tamagui';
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
    <XStack items="center" self="flex-start" gap={4} rounded={999} bg={t.bg as never} px={8} py={2}>
      {icon}
      {typeof children === 'string' ? (
        <Text fontSize={12} fontWeight="600" color={t.fg as never}>
          {children}
        </Text>
      ) : (
        children
      )}
    </XStack>
  );
}

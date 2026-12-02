import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface SectionCardProps {
  title: string;
  subtitle?: string;
  /** Right side of the heading row, e.g. an Edit button. */
  action?: ReactNode;
  children: ReactNode;
}

/** A white card with a heading row; use it to group a section of a screen. */
export default function SectionCard({ title, subtitle, action, children }: SectionCardProps) {
  return (
    <View
      style={{
        borderRadius: 12,
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.charcoal10,
        padding: 16,
        gap: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 20, fontWeight: '700', color: colors.charcoal }}>
            {title}
          </Text>
          {subtitle && <Text style={{ marginTop: 2, fontSize: 13, color: colors.charcoal60 }}>{subtitle}</Text>}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}

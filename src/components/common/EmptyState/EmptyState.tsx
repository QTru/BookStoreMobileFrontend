import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  text?: string;
  /** Usually a <Button>. */
  action?: ReactNode;
}

/** Centered "nothing here" block: icon, heading, short text and an optional button. */
export default function EmptyState({ icon: Icon, title, text, action }: EmptyStateProps) {
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 }}>
      {Icon && <Icon size={44} color={colors.forest40} />}
      <Text style={{ fontFamily: serifFont, fontSize: 20, fontWeight: '700', color: colors.charcoal, textAlign: 'center' }}>
        {title}
      </Text>
      {text && <Text style={{ fontSize: 14, color: colors.charcoal60, textAlign: 'center' }}>{text}</Text>}
      {action && <View style={{ marginTop: 8 }}>{action}</View>}
    </View>
  );
}

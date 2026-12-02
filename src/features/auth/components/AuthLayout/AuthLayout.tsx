import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { BookOpen } from 'lucide-react-native';
import Screen from '@/components/common/Screen/Screen';
import { APP_NAME } from '@/utils/constants';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface AuthLayoutProps {
  title: string;
  /** Text or elements under the title (e.g. a link to the other auth screen). */
  subtitle: ReactNode;
  children: ReactNode;
}

/** Log in / Sign up frame: brand banner on top, then the title, subtitle and the form. */
export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <Screen gap={20}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, backgroundColor: colors.forest, padding: 16 }}>
        <BookOpen size={26} color={colors.accent} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: serifFont, fontSize: 22, fontWeight: '700', color: colors.paper }}>{APP_NAME}</Text>
          <Text style={{ fontSize: 13, color: colors.paper70 }}>Your next favourite read is waiting.</Text>
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 28, fontWeight: '700', color: colors.charcoal }}>
          {title}
        </Text>
        {typeof subtitle === 'string' ? <Text style={{ fontSize: 14, color: colors.charcoal70 }}>{subtitle}</Text> : subtitle}
      </View>

      <View style={{ gap: 16 }}>{children}</View>
    </Screen>
  );
}

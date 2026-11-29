import type { ReactNode } from 'react';
import { BookOpen } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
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
      <XStack items="center" gap={8} rounded={12} bg="forest" p={16}>
        <BookOpen size={26} color={colors.accent} />
        <View flex={1}>
          <Text style={{ fontFamily: serifFont }} fontSize={22} fontWeight="700" color="paper">
            {APP_NAME}
          </Text>
          <Text fontSize={13} color="paper70">
            Your next favourite read is waiting.
          </Text>
        </View>
      </XStack>

      <YStack gap={4}>
        <Text role="heading" style={{ fontFamily: serifFont }} fontSize={28} fontWeight="700" color="charcoal">
          {title}
        </Text>
        {typeof subtitle === 'string' ? (
          <Text fontSize={14} color="charcoal70">
            {subtitle}
          </Text>
        ) : (
          subtitle
        )}
      </YStack>

      <YStack gap={16}>{children}</YStack>
    </Screen>
  );
}

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text, View, YStack } from 'tamagui';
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
    <Animated.View entering={FadeInDown.duration(250)}>
      <YStack items="center" gap={8} py={48} px={24}>
        {Icon && <Icon size={44} color={colors.forest40} />}
        <Text style={{ fontFamily: serifFont }} fontSize={20} fontWeight="700" color="charcoal" text="center">
          {title}
        </Text>
        {text && (
          <Text fontSize={14} color="charcoal60" text="center">
            {text}
          </Text>
        )}
        {action && <View mt={8}>{action}</View>}
      </YStack>
    </Animated.View>
  );
}

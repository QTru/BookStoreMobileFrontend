import type { ReactNode } from 'react';
import { Text, View, XStack, YStack } from 'tamagui';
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
    <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" p={16} gap={16}>
      <XStack items="flex-start" justify="space-between" gap={12}>
        <View flex={1}>
          <Text role="heading" style={{ fontFamily: serifFont }} fontSize={20} fontWeight="700" color="charcoal">
            {title}
          </Text>
          {subtitle && (
            <Text mt={2} fontSize={13} color="charcoal60">
              {subtitle}
            </Text>
          )}
        </View>
        {action}
      </XStack>
      {children}
    </YStack>
  );
}

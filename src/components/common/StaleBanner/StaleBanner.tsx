import { Pressable } from 'react-native';
import { CloudOff } from 'lucide-react-native';
import { Text, XStack } from 'tamagui';
import { colors } from '@/styles/colors';

interface StaleBannerProps {
  /** True when a refresh failed but older data is still on screen (RTK `isError && data !== undefined`). */
  show: boolean;
  onRetry: () => void;
}

/**
 * Thin notice for the case polling cannot solve: the last refresh failed (after the retries in services/retry.ts)
 * but the screen still has data. Keep showing the data, put this above it, and let the user try again.
 */
export default function StaleBanner({ show, onRetry }: StaleBannerProps) {
  if (!show) return null;
  return (
    <XStack role="status" items="center" gap={8} rounded={6} bg="amber50" px={12} py={8}>
      <CloudOff size={16} color={colors.amber700} />
      <Text flex={1} fontSize={13} color="amber700">
        Can&apos;t refresh right now. Showing the last loaded data.
      </Text>
      <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
        <Text fontSize={13} fontWeight="600" color="amber700" textDecorationLine="underline">
          Try again
        </Text>
      </Pressable>
    </XStack>
  );
}

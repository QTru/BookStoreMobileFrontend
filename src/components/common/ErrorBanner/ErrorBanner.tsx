import { Pressable } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { Text, XStack } from 'tamagui';
import { colors } from '@/styles/colors';

interface ErrorBannerProps {
  message: string;
  /** Adds a "Try again" link. */
  onRetry?: () => void;
}

/** Red inline message for failed requests and form-level errors. */
export default function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <XStack role="alert" items="flex-start" gap={8} rounded={6} bg="red50" p={12}>
      <AlertCircle size={18} color={colors.red700} style={{ marginTop: 1 }} />
      <Text flex={1} fontSize={14} color="red700">
        {message}
      </Text>
      {onRetry && (
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
          <Text fontSize={14} fontWeight="600" color="red700" textDecorationLine="underline">
            Try again
          </Text>
        </Pressable>
      )}
    </XStack>
  );
}

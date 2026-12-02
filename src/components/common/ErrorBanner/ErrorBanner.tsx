import { Pressable, Text, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { colors } from '@/styles/colors';

interface ErrorBannerProps {
  message: string;
  /** Adds a "Try again" link. */
  onRetry?: () => void;
}

/** Red inline message for failed requests and form-level errors. */
export default function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        borderRadius: 6,
        backgroundColor: colors.red50,
        padding: 12,
      }}
    >
      <AlertCircle size={18} color={colors.red700} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, fontSize: 14, color: colors.red700 }}>{message}</Text>
      {onRetry && (
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.red700, textDecorationLine: 'underline' }}>
            Try again
          </Text>
        </Pressable>
      )}
    </View>
  );
}

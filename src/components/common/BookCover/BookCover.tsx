import { useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { BookOpen } from 'lucide-react-native';
import { Text, View, YStack } from 'tamagui';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface BookCoverProps {
  /** Absolute image URL from the backend (or null). */
  src: string | null;
  title: string;
  iconSize?: number;
  /** Overlays such as a discount badge (positioned absolutely by the caller). */
  children?: ReactNode;
  /** Use `width` (the height follows the 2:3 ratio) or let the parent size it. */
  style?: StyleProp<ViewStyle>;
}

/**
 * 2:3 book cover. The placeholder (icon + title) stays underneath until the image has
 * actually loaded, so missing, broken or very slow cover URLs never show an empty box.
 */
export default function BookCover({ src, title, iconSize = 40, children, style }: BookCoverProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <View position="relative" style={[{ aspectRatio: 2 / 3 }, style]} overflow="hidden" bg="forest05">
      <YStack flex={1} items="center" justify="center" gap={8} p={12}>
        <BookOpen size={iconSize} color={colors.forest40} />
        <Text numberOfLines={3} style={{ fontFamily: serifFont }} fontSize={13} text="center" color="forest60">
          {title}
        </Text>
      </YStack>
      {src && !failed && (
        <Image
          source={{ uri: src }}
          accessibilityLabel={title}
          contentFit="cover"
          transition={150}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: loaded ? 1 : 0 }}
        />
      )}
      {children}
    </View>
  );
}

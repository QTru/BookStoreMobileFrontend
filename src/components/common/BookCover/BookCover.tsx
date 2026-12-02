import { useState, type ReactNode } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { BookOpen } from 'lucide-react-native';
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
    <View style={[{ aspectRatio: 2 / 3, overflow: 'hidden', backgroundColor: colors.forest05 }, style]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 }}>
        <BookOpen size={iconSize} color={colors.forest40} />
        <Text numberOfLines={3} style={{ fontFamily: serifFont, fontSize: 13, textAlign: 'center', color: colors.forest60 }}>
          {title}
        </Text>
      </View>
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

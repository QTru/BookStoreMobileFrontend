import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '@/styles/colors';

interface ScreenProps {
  children: ReactNode;
  /** Wrap the content in a ScrollView (default). Use false when the child is a FlatList. */
  scroll?: boolean;
  /** Adds pull-to-refresh to the ScrollView (only with `scroll`). */
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Which edges get safe-area padding. Screens inside the tab bar should leave 'bottom' out (default). */
  edges?: Edge[];
  /** 16px padding around the content (default true). */
  padded?: boolean;
  /** Spacing between direct children. */
  gap?: number;
  contentStyle?: StyleProp<ViewStyle>;
}

/** SafeArea + paper background + optional scroll / pull-to-refresh, with the keyboard kept off the inputs. */
export default function Screen({
  children,
  scroll = true,
  onRefresh,
  refreshing = false,
  edges = ['top', 'left', 'right'],
  padded = true,
  gap,
  contentStyle,
}: ScreenProps) {
  const inner: StyleProp<ViewStyle> = [padded ? { padding: 16 } : null, gap ? { gap } : null, contentStyle];

  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.paper }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={[{ flexGrow: 1 }, inner]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={
              onRefresh ? (
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

import type { ComponentProps, ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text, View, XStack, YStack } from 'tamagui';
import { ChevronRight, Lock, Trash2 } from 'lucide-react-native';
import type { Edge } from 'react-native-safe-area-context';
import Screen from '@/components/common/Screen/Screen';
import Badge, { type BadgeTone } from '@/components/common/Badge/Badge';
import Button from '@/components/common/Button/Button';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

/**
 * Admin screens sit under the Stack header (it already covers the status bar), so no top safe-area padding;
 * bottom is added because there is no tab bar.
 */
export const ADMIN_EDGES: Edge[] = ['left', 'right', 'bottom'];

/** `Screen` preset for admin pages (same props; edges default to ADMIN_EDGES). Use `scroll={false}` for FlatLists, or <AdminList>. */
export function AdminScreen({ edges = ADMIN_EDGES, gap = 16, ...props }: ComponentProps<typeof Screen>) {
  return <Screen edges={edges} gap={gap} {...props} />;
}

/**
 * In-page heading: title, one-line description and the page's main actions. The Stack header already shows the
 * route title, so use this only when the page needs a description or actions (it renders nothing without them).
 */
export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  if (!title && !description && !actions) return null;
  return (
    <YStack gap={8}>
      {title ? (
        <Text role="heading" style={{ fontFamily: serifFont }} fontSize={24} fontWeight="700" color="charcoal">
          {title}
        </Text>
      ) : null}
      {description ? (
        <Text fontSize={13} color="charcoal60">
          {description}
        </Text>
      ) : null}
      {actions ? (
        <XStack flexWrap="wrap" gap={8}>
          {actions}
        </XStack>
      ) : null}
    </YStack>
  );
}

/** Status pill: `<StatusBadge {...BOOK_STATUS[book.status]} />` (adminLabels entries carry `label` and `tone`). */
export function StatusBadge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  return <Badge tone={tone}>{label}</Badge>;
}

/** A titled white panel (lighter than SectionCard: smaller heading, optional actions). */
export function Panel({
  title,
  actions,
  children,
  style,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" p={16} gap={12} style={style as never}>
      {(title || actions) && (
        <XStack items="center" justify="space-between" gap={8}>
          {title ? (
            <Text role="heading" flex={1} fontSize={16} fontWeight="700" color="charcoal">
              {title}
            </Text>
          ) : (
            <View flex={1} />
          )}
          {actions}
        </XStack>
      )}
      {children}
    </YStack>
  );
}

const cardBox = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 10,
  borderRadius: 12,
  backgroundColor: colors.white,
  borderWidth: 1,
  borderColor: colors.charcoal10,
  padding: 14,
} as const;

/**
 * A tappable row card for AdminList items (white, bordered, with a chevron when `onPress` is set). Fades in from
 * below; pass `index` (position in the list) so only the first few cards animate, staggered.
 */
export function AdminCard({
  children,
  onPress,
  style,
  index = 0,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  index?: number;
}) {
  const entering = index < 10 ? FadeInDown.duration(220).delay(index * 30) : undefined;
  if (!onPress) {
    return (
      <Animated.View entering={entering} style={[cardBox, style]}>
        {children}
      </Animated.View>
    );
  }
  return (
    <Animated.View entering={entering}>
      <PressableScale onPress={onPress} accessibilityRole="button" pressedScale={0.98} style={[cardBox, style]}>
        <YStack flex={1} gap={4}>
          {children}
        </YStack>
        <ChevronRight size={18} color={colors.charcoal50} />
      </PressableScale>
    </Animated.View>
  );
}

/**
 * Delete button that follows the delete rules: enabled when the record can be deleted, otherwise locked with
 * the reasons written under it.
 */
export function DeleteButton({
  deletable,
  reasons,
  onDelete,
  label,
  compact,
}: {
  deletable: boolean;
  reasons: string[];
  onDelete: () => void;
  /** e.g. "Delete book". */
  label: string;
  /** Icon-only button for list cards. */
  compact?: boolean;
}) {
  const why = reasons.join('; ');
  const Icon = deletable ? Trash2 : Lock;
  if (compact) {
    return (
      <Pressable
        onPress={onDelete}
        disabled={!deletable}
        accessibilityRole="button"
        accessibilityLabel={deletable ? label : `${label}. Cannot delete: ${why}`}
        hitSlop={8}
        style={{ padding: 6, opacity: deletable ? 1 : 0.4 }}
      >
        <Icon size={18} color={deletable ? colors.red600 : colors.charcoal60} />
      </Pressable>
    );
  }
  return (
    <YStack gap={6}>
      <Button variant="danger" disabled={!deletable} onPress={onDelete} icon={<Icon size={16} color={colors.white} />}>
        {label}
      </Button>
      {!deletable && (
        <Text fontSize={12} color="charcoal60">
          Cannot delete: {why}.
        </Text>
      )}
    </YStack>
  );
}

import type { ComponentProps, ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronRight, Lock, Trash2 } from 'lucide-react-native';
import type { Edge } from 'react-native-safe-area-context';
import Screen from '@/components/common/Screen/Screen';
import Badge, { type BadgeTone } from '@/components/common/Badge/Badge';
import Button from '@/components/common/Button/Button';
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
    <View style={{ gap: 8 }}>
      {title ? (
        <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 24, fontWeight: '700', color: colors.charcoal }}>
          {title}
        </Text>
      ) : null}
      {description ? <Text style={{ fontSize: 13, color: colors.charcoal60 }}>{description}</Text> : null}
      {actions ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{actions}</View> : null}
    </View>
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
    <View style={[{ borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 16, gap: 12 }, style]}>
      {(title || actions) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {title ? (
            <Text accessibilityRole="header" style={{ flex: 1, fontSize: 16, fontWeight: '700', color: colors.charcoal }}>
              {title}
            </Text>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {actions}
        </View>
      )}
      {children}
    </View>
  );
}

/** A tappable row card for AdminList items (white, bordered, with a chevron when `onPress` is set). */
export function AdminCard({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const box: StyleProp<ViewStyle> = [
    { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 14 },
    style,
  ];
  if (!onPress) return <View style={box}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [box, pressed ? { backgroundColor: colors.forest05 } : null]}>
      <View style={{ flex: 1, gap: 4 }}>{children}</View>
      <ChevronRight size={18} color={colors.charcoal50} />
    </Pressable>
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
    <View style={{ gap: 6 }}>
      <Button variant="danger" disabled={!deletable} onPress={onDelete} icon={<Icon size={16} color={colors.white} />}>
        {label}
      </Button>
      {!deletable && <Text style={{ fontSize: 12, color: colors.charcoal60 }}>Cannot delete: {why}.</Text>}
    </View>
  );
}

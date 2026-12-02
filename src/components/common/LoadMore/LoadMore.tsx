import { ActivityIndicator, Text, View } from 'react-native';
import { colors } from '@/styles/colors';
import Button from '../Button/Button';

interface LoadMoreProps {
  /** A next page is being fetched. */
  loading?: boolean;
  /** There are more pages. When false and not loading, renders nothing (or `endText`). */
  hasMore: boolean;
  onLoadMore: () => void;
  /** Shown at the end of the list, e.g. "You've reached the end". */
  endText?: string;
}

/**
 * Replaces web Pagination on mobile: use as a FlatList `ListFooterComponent`
 * (and also call onLoadMore from the list's `onEndReached`). Shows a spinner while loading,
 * a "Load more" button as fallback, nothing when the list is complete.
 */
export default function LoadMore({ loading = false, hasMore, onLoadMore, endText }: LoadMoreProps) {
  if (loading) {
    return (
      <View style={{ paddingVertical: 16 }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (!hasMore) {
    return endText ? (
      <Text style={{ paddingVertical: 16, textAlign: 'center', fontSize: 12, color: colors.charcoal50 }}>{endText}</Text>
    ) : null;
  }
  return (
    <View style={{ alignItems: 'center', paddingVertical: 16 }}>
      <Button variant="outline" size="sm" onPress={onLoadMore}>
        Load more
      </Button>
    </View>
  );
}

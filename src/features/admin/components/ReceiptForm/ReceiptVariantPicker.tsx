import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import { Plus, Search } from 'lucide-react-native';
import BookCover from '@/components/common/BookCover/BookCover';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Modal from '@/components/common/Modal/Modal';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { adminError } from '@/features/admin/adminErrors';
import { MAX_LINES } from '@/features/admin/receiptMath';
import { useGetReceiptVariantsQuery } from '@/features/admin/services/adminApi';
import { colors } from '@/styles/colors';
import { formatCurrencyExact } from '@/utils/formatCurrency';
import type { ReceiptVariant } from '@/types/admin.types';

/** Pick the physical editions to receive: search by title, SKU or ISBN, then add them to the receipt. */
export default function ReceiptVariantPicker({
  open,
  onClose,
  supplierId,
  selected,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  /** The supplier's last price for each edition is shown next to it. */
  supplierId: number;
  /** Variant ids already on the receipt. */
  selected: Set<number>;
  onAdd: (variant: ReceiptVariant) => void;
}) {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const {
    currentData: variants,
    isFetching,
    error,
    refetch,
  } = useGetReceiptVariantsQuery({ q, supplierId }, { skip: !open });
  const searching = text.trim() !== q || (isFetching && !variants);
  const full = selected.size >= MAX_LINES;
  const [focused, setFocused] = useState(false);

  return (
    <Modal open={open} onClose={onClose} title="Add editions" variant="sheet">
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          borderRadius: 8,
          borderWidth: focused ? 2 : 1,
          borderColor: focused ? colors.accent : colors.charcoal20,
          backgroundColor: colors.white,
          paddingHorizontal: 12,
        }}
      >
        <Search size={16} color={colors.charcoal50} />
        <TextInput
          accessibilityLabel="Search physical editions"
          value={text}
          maxLength={200}
          onChangeText={setText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Title, SKU or ISBN"
          placeholderTextColor={colors.charcoal50}
          returnKeyType="search"
          autoCorrect={false}
          style={{ flex: 1, paddingVertical: 10, fontSize: 15, color: colors.charcoal }}
        />
      </View>

      {searching ? (
        <View accessibilityRole="progressbar" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ActivityIndicator size="small" color={colors.forest} />
          <Text style={{ fontSize: 12, color: colors.charcoal60 }}>Searching editions…</Text>
        </View>
      ) : error ? (
        <ErrorBanner message={adminError(error).message} onRetry={() => void refetch()} />
      ) : (
        <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.charcoal10 }}>
          {variants?.map((variant, i) => {
            const added = selected.has(variant.id);
            return (
              <View
                key={variant.id}
                style={{
                  gap: 8,
                  padding: 12,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.charcoal10,
                }}
              >
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <BookCover src={variant.coverImageUrl} title={variant.title} iconSize={17} style={{ width: 40, borderRadius: 4 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>{variant.title}</Text>
                    <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                      {variant.sku} · {FORMAT_LABELS[variant.format]}
                    </Text>
                    <Text style={{ marginTop: 4, fontSize: 12, color: colors.charcoal60 }}>
                      In stock {variant.stock.toLocaleString()} · available {(variant.stock - variant.reserved).toLocaleString()} ·
                      cover {formatCurrencyExact(variant.coverPrice)}
                    </Text>
                    {variant.lastUnitCost !== null && (
                      <Text style={{ marginTop: 2, fontSize: 12, color: colors.forest }}>
                        Last cost from this supplier: {formatCurrencyExact(variant.lastUnitCost)} (discount{' '}
                        {variant.lastDiscount ?? 0}%)
                      </Text>
                    )}
                  </View>
                </View>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={full && !added}
                  onPress={() => onAdd(variant)}
                  icon={<Plus size={14} color={colors.charcoal} />}
                  style={{ alignSelf: 'flex-end' }}
                >
                  {added ? 'Add 1 more' : 'Add'}
                </Button>
              </View>
            );
          })}
          {variants?.length === 0 && (
            <Text style={{ paddingVertical: 32, textAlign: 'center', fontSize: 14, color: colors.charcoal60 }}>
              No physical edition matches your search.
            </Text>
          )}
        </View>
      )}

      {(full || variants?.length === 20) && (
        <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
          {full
            ? `Limit of ${MAX_LINES} editions reached. You can still add copies of the ones selected.`
            : 'Showing the first 20: refine your search to see more.'}
        </Text>
      )}
      <Button fullWidth onPress={onClose}>
        Done
      </Button>
    </Modal>
  );
}

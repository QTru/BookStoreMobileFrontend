import { useEffect, useState } from 'react';
import { ActivityIndicator, TextInput } from 'react-native';
import { Plus, Search } from 'lucide-react-native';
import { Text, XStack, YStack } from 'tamagui';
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
      <XStack
        items="center"
        gap={8}
        rounded={8}
        borderWidth={focused ? 2 : 1}
        borderColor={focused ? 'accent' : 'charcoal20'}
        bg="white"
        px={12}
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
      </XStack>

      {searching ? (
        <XStack role="status" items="center" gap={8}>
          <ActivityIndicator size="small" color={colors.forest} />
          <Text fontSize={12} color="charcoal60">
            Searching editions…
          </Text>
        </XStack>
      ) : error ? (
        <ErrorBanner message={adminError(error).message} onRetry={() => void refetch()} />
      ) : (
        <YStack rounded={8} borderWidth={1} borderColor="charcoal10">
          {variants?.map((variant, i) => {
            const added = selected.has(variant.id);
            return (
              <YStack
                key={variant.id}
                gap={8}
                p={12}
                borderTopWidth={i === 0 ? 0 : 1}
                borderTopColor="charcoal10"
              >
                <XStack gap={12}>
                  <BookCover src={variant.coverImageUrl} title={variant.title} iconSize={17} style={{ width: 40, borderRadius: 4 }} />
                  <YStack flex={1}>
                    <Text fontSize={14} fontWeight="700" color="charcoal" text="left">
                      {variant.title}
                    </Text>
                    <Text fontSize={12} color="charcoal60" text="left">
                      {variant.sku} · {FORMAT_LABELS[variant.format]}
                    </Text>
                    <Text mt={4} fontSize={12} color="charcoal60" text="left">
                      In stock {variant.stock.toLocaleString()} · available{' '}
                      {(variant.stock - variant.reserved).toLocaleString()} · cover{' '}
                      {formatCurrencyExact(variant.coverPrice)}
                    </Text>
                    {variant.lastUnitCost !== null && (
                      <Text mt={2} fontSize={12} color="forest" text="left">
                        Last cost from this supplier: {formatCurrencyExact(variant.lastUnitCost)} (discount{' '}
                        {variant.lastDiscount ?? 0}%)
                      </Text>
                    )}
                  </YStack>
                </XStack>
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
              </YStack>
            );
          })}
          {variants?.length === 0 && (
            <Text py={32} text="center" fontSize={14} color="charcoal60">
              No physical edition matches your search.
            </Text>
          )}
        </YStack>
      )}

      {(full || variants?.length === 20) && (
        <Text fontSize={12} color="charcoal60" text="left">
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

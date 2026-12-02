import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Search } from 'lucide-react-native';
import Button from '@/components/common/Button/Button';
import Checkbox from '@/components/common/Checkbox/Checkbox';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import FormField from '@/components/common/FormField/FormField';
import Modal from '@/components/common/Modal/Modal';
import { adminError } from '@/features/admin/adminErrors';
import { useCreateShipmentMutation, useGetAssignableItemsQuery } from '@/features/admin/services/adminApi';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { colors } from '@/styles/colors';

/**
 * Opens an extra package for a confirmed order: type the order code, tick the physical lines that are in no package
 * yet (confirming an order already puts them all in one, so this is for lines taken out of a deleted package).
 */
export default function ShipmentCreateDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  /** Called with the new shipment's id. */
  onCreated: (id: number) => void;
}) {
  return (
    <Modal open={open} title="Add shipment" onClose={onClose} variant="sheet">
      {open && <CreateForm onClose={onClose} onCreated={onCreated} />}
    </Modal>
  );
}

function CreateForm({ onClose, onCreated }: { onClose: () => void; onCreated: (id: number) => void }) {
  const dispatch = useAppDispatch();
  const [typed, setTyped] = useState('');
  const [code, setCode] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const { data: items, isFetching, error } = useGetAssignableItemsQuery(code, { skip: code === '' });
  const [create, { isLoading: creating }] = useCreateShipmentMutation();

  const find = () => {
    if (typed.trim() === '') return;
    setPicked([]);
    setBanner(null);
    setCode(typed.trim());
  };

  const submit = async () => {
    setBanner(null);
    try {
      const made = await create({ orderCode: code, itemIds: picked }).unwrap();
      dispatch(showToast({ message: `Shipment #${made.shipment.id} was added to ${code}.` }));
      onClose();
      onCreated(made.shipment.id);
    } catch (caught) {
      setBanner(adminError(caught).message);
    }
  };

  const notFound = error && 'status' in error && error.status === 404;
  return (
    <View style={{ gap: 16 }}>
      <FormField
        label="Order code"
        value={typed}
        onChangeText={setTyped}
        placeholder="ORD202600001"
        maxLength={30}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="search"
        onSubmitEditing={find}
      />
      <Button
        variant="outline"
        disabled={typed.trim() === ''}
        loading={isFetching}
        onPress={find}
        icon={<Search size={16} color={colors.charcoal} />}
      >
        Find items
      </Button>

      {banner && <ErrorBanner message={banner} />}
      {notFound && <ErrorBanner message={`There is no order ${code}.`} />}

      {items && items.length === 0 && (
        <Text accessibilityRole="alert" style={{ borderRadius: 6, backgroundColor: colors.charcoal10, padding: 12, fontSize: 14, color: colors.charcoal70 }}>
          Every physical item of {code} is already in a package.
        </Text>
      )}
      {items && items.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>
            Items waiting for a package
          </Text>
          <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.charcoal10 }}>
            {items.map((item, i) => (
              <View
                key={item.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.charcoal10,
                }}
              >
                <Checkbox
                  style={{ flex: 1 }}
                  checked={picked.includes(item.id)}
                  onChange={(on) => setPicked((p) => (on ? [...p, item.id] : p.filter((id) => id !== item.id)))}
                >
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
                      {item.productTitle}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{item.sku}</Text>
                  </View>
                </Checkbox>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>× {item.quantity}</Text>
              </View>
            ))}
          </View>
          <Pressable
            onPress={() => setPicked(picked.length === items.length ? [] : items.map((i) => i.id))}
            accessibilityRole="button"
            hitSlop={8}
            style={{ alignSelf: 'flex-start' }}
          >
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.forest, textDecorationLine: 'underline' }}>
              {picked.length === items.length ? 'Clear selection' : 'Select all'}
            </Text>
          </Pressable>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Button fullWidth disabled={picked.length === 0} loading={creating} onPress={() => void submit()}>
          Add shipment
        </Button>
        <Button fullWidth variant="ghost" onPress={onClose}>
          Cancel
        </Button>
      </View>
    </View>
  );
}

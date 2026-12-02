import { useState } from 'react';
import { View } from 'react-native';
import { MapPinned, Plus } from 'lucide-react-native';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import type { QueryError } from '@/services/axiosBaseQuery';
import type { AuthUser } from '@/types/auth.types';
import type { Address, AddressInput } from '@/types/account.types';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import SectionCard from '@/components/common/SectionCard/SectionCard';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { colors } from '@/styles/colors';
import {
  useAddAddressMutation,
  useDeleteAddressMutation,
  useGetAddressesQuery,
  useSetDefaultAddressMutation,
  useUpdateAddressMutation,
} from '../../services/accountApi';
import { usePasswordConfirmation } from '../../hooks/usePasswordConfirmation';
import AddressCard from '../AddressCard/AddressCard';
import { MAX_ADDRESSES, formatArea } from '../../addressValidation';
import AddressFormDialog from '../AddressFormDialog/AddressFormDialog';

/**
 * Address book as a list of cards: the default address first (outlined), "Set as default" on the
 * others, and an "Add new address" button at the end. Every change asks for the current password.
 */
export default function AddressBook({ user }: { user: AuthUser }) {
  const dispatch = useAppDispatch();
  const { data: addresses = [], isLoading, error, refetch } = useGetAddressesQuery(user.id);
  const [addAddress] = useAddAddressMutation();
  const [updateAddress] = useUpdateAddressMutation();
  const [setDefaultAddress] = useSetDefaultAddressMutation();
  const [deleteAddress] = useDeleteAddressMutation();
  const { ask, dialog } = usePasswordConfirmation();

  /** undefined: form closed; null: adding; an address: editing it. */
  const [editing, setEditing] = useState<Address | null | undefined>(undefined);
  const toast = (message: string, tone: 'info' | 'warning' = 'info') => dispatch(showToast({ message, tone }));
  const provinces = [...new Set(addresses.map((a) => a.province))];
  const full = addresses.length >= MAX_ADDRESSES;

  const handleSubmit = (input: AddressInput, showError: (error: QueryError) => void) => {
    const target = editing;
    ask({
      title: target ? 'Save address changes' : 'Add a new address',
      confirmLabel: target ? 'Save address' : 'Add address',
      run: async (currentPassword) => {
        if (target) await updateAddress({ ...input, id: target.id, currentPassword }).unwrap();
        else await addAddress({ ...input, currentPassword }).unwrap();
        setEditing(undefined);
        toast(target ? 'Address updated.' : 'Address added.');
      },
      onError: showError,
    });
  };

  const makeDefault = (address: Address) =>
    ask({
      title: `Make "${address.addressLine}" your default address`,
      confirmLabel: 'Set as default',
      run: async (currentPassword) => {
        await setDefaultAddress({ id: address.id, currentPassword }).unwrap();
        toast('Default address updated.');
      },
      onError: (e) => toast(e.message, 'warning'),
    });

  const remove = (address: Address) =>
    ask({
      title: `Delete "${address.addressLine}, ${formatArea(address)}"`,
      confirmLabel: 'Delete address',
      danger: true,
      run: async (currentPassword) => {
        await deleteAddress({ id: address.id, currentPassword }).unwrap();
        toast(
          address.isDefault && addresses.length > 1
            ? 'Address deleted. Your newest address is now the default.'
            : 'Address deleted.',
        );
      },
      onError: (e) => toast(e.message, 'warning'),
    });

  return (
    <SectionCard
      title="Address book"
      subtitle={`Your default address is used first at checkout. Up to ${MAX_ADDRESSES} addresses.`}
    >
      {isLoading ? (
        <View style={{ gap: 12 }}>
          <Skeleton height={130} radius={10} />
          <Skeleton height={130} radius={10} />
        </View>
      ) : error ? (
        <ErrorBanner message={error.message ?? 'Could not load addresses'} onRetry={() => void refetch()} />
      ) : (
        <View style={{ gap: 12 }}>
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={() => setEditing(address)}
              onDelete={() => remove(address)}
              onMakeDefault={() => makeDefault(address)}
            />
          ))}
          <Button
            variant="outline"
            fullWidth
            disabled={full}
            onPress={() => setEditing(null)}
            icon={
              addresses.length === 0 ? (
                <MapPinned size={18} color={colors.charcoal} />
              ) : (
                <Plus size={18} color={colors.charcoal} />
              )
            }
          >
            {full
              ? `Address book full (${MAX_ADDRESSES})`
              : addresses.length === 0
                ? 'No saved addresses yet. Add one'
                : 'Add new address'}
          </Button>
        </View>
      )}

      <AddressFormDialog
        open={editing !== undefined}
        address={editing ?? null}
        defaults={{ recipientName: user.fullName, phone: user.phone ?? '' }}
        isFirst={addresses.length === 0}
        provinces={provinces}
        onClose={() => setEditing(undefined)}
        onSubmit={handleSubmit}
      />
      {dialog}
    </SectionCard>
  );
}

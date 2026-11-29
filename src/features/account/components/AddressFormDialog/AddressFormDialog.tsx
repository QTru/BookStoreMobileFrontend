import { useState } from 'react';
import { Text, View, XStack, YStack } from 'tamagui';
import Modal from '@/components/common/Modal/Modal';
import Checkbox from '@/components/common/Checkbox/Checkbox';
import FormField from '@/components/common/FormField/FormField';
import Button from '@/components/common/Button/Button';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import type { QueryError } from '@/services/axiosBaseQuery';
import type { Address, AddressInput } from '@/types/account.types';
import { colors } from '@/styles/colors';
import { validateAddress, type AddressErrors, type AddressField } from '../../addressValidation';

interface AddressFormDialogProps {
  open: boolean;
  /** The address being edited; null adds a new one. */
  address: Address | null;
  /** Prefill for a new address (the account holder's name and phone). */
  defaults: Pick<AddressInput, 'recipientName' | 'phone'>;
  /** The first address always becomes the default. */
  isFirst: boolean;
  /** Provinces already in the book, offered as tappable suggestions. */
  provinces: string[];
  onClose: () => void;
  /**
   * Validated input: the caller asks for the password and saves. It calls back with an error to
   * show (on a field when the server names one).
   */
  onSubmit: (input: AddressInput, showError: (error: QueryError) => void) => void;
}

const toInput = (address: Address): AddressInput => ({
  recipientName: address.recipientName,
  phone: address.phone,
  province: address.province,
  district: address.district ?? '',
  ward: address.ward,
  addressLine: address.addressLine,
  makeDefault: address.isDefault,
});

export default function AddressFormDialog(props: AddressFormDialogProps) {
  const { open, address, onClose } = props;
  return (
    <Modal
      open={open}
      variant="sheet"
      title={address ? 'Edit address' : 'Add a new address'}
      description="Used for delivery; you can pick another address at checkout."
      onClose={onClose}
    >
      {/* Remounted per opening, so the form starts from the right values. */}
      {open && <AddressForm key={address?.id ?? 'new'} {...props} />}
    </Modal>
  );
}

function AddressForm({ address, defaults, isFirst, provinces, onClose, onSubmit }: AddressFormDialogProps) {
  const [form, setForm] = useState<AddressInput>(() =>
    address
      ? toInput(address)
      : { ...defaults, province: '', district: '', ward: '', addressLine: '', makeDefault: isFirst },
  );
  const [errors, setErrors] = useState<AddressErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const lockedDefault = isFirst || !!address?.isDefault;

  const set = (field: AddressField) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: null }));
  };

  const handleSubmit = () => {
    const next = validateAddress(form);
    setErrors(next);
    setBanner(null);
    if (Object.values(next).some(Boolean)) return;
    onSubmit(form, (error) => {
      if (error.parameter && error.parameter in form) setErrors({ [error.parameter as AddressField]: error.message });
      else setBanner(error.message);
    });
  };

  const suggestions = provinces.filter((p) => p !== form.province);

  return (
    <YStack gap={16}>
      {banner && <ErrorBanner message={banner} />}
      <FormField label="Recipient name" autoComplete="name" textContentType="name" value={form.recipientName} onChangeText={set('recipientName')} error={errors.recipientName} />
      <FormField
        label="Phone"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        value={form.phone}
        onChangeText={set('phone')}
        error={errors.phone}
      />
      <FormField
        label="Street address"
        autoComplete="street-address"
        textContentType="streetAddressLine1"
        placeholder="House number, street"
        value={form.addressLine}
        onChangeText={set('addressLine')}
        error={errors.addressLine}
      />
      <FormField label="Ward / commune" placeholder="e.g. Phường Bến Nghé" value={form.ward} onChangeText={set('ward')} error={errors.ward} />
      <FormField
        label="District"
        optional
        placeholder="e.g. Quận 1"
        value={form.district}
        onChangeText={set('district')}
        error={errors.district}
        hint="Leave empty for addresses under the new two-level units."
      />
      <FormField
        label="Province / city"
        textContentType="addressState"
        placeholder="e.g. Thành phố Hồ Chí Minh"
        value={form.province}
        onChangeText={set('province')}
        error={errors.province}
        hint={
          suggestions.length > 0 ? (
            <XStack flexWrap="wrap" gap={6}>
              {suggestions.map((province) => (
                <PressableScale
                  key={province}
                  onPress={() => set('province')(province)}
                  style={{ borderRadius: 999, borderWidth: 1, borderColor: colors.charcoal20, paddingHorizontal: 10, paddingVertical: 4 }}
                >
                  <Text fontSize={12} color="charcoal70">
                    {province}
                  </Text>
                </PressableScale>
              ))}
            </XStack>
          ) : undefined
        }
      />

      <View>
        <Checkbox
          checked={lockedDefault || form.makeDefault}
          disabled={lockedDefault}
          onChange={(checked) => setForm((f) => ({ ...f, makeDefault: checked }))}
        >
          Set as default address
        </Checkbox>
        {lockedDefault && (
          <Text ml={30} fontSize={12} color="charcoal50" text="left">
            {isFirst
              ? 'Your first address is always the default.'
              : 'This is your default address. To change it, set another address as default.'}
          </Text>
        )}
      </View>

      <XStack justify="flex-end" gap={8}>
        <Button variant="ghost" onPress={onClose}>
          Cancel
        </Button>
        <Button onPress={handleSubmit}>{address ? 'Save address' : 'Add address'}</Button>
      </XStack>
    </YStack>
  );
}

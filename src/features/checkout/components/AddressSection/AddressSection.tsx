import { Text, View, XStack, YStack } from 'tamagui';
import { MapPin, Plus } from 'lucide-react-native';
import Checkbox from '@/components/common/Checkbox/Checkbox';
import FormField from '@/components/common/FormField/FormField';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import { MAX_ADDRESSES, formatArea, type AddressErrors, type AddressField } from '@/features/account/addressValidation';
import type { Address } from '@/types/account.types';
import type { ShippingAddressInput } from '@/types/checkout.types';
import { colors } from '@/styles/colors';
import CheckoutSection, { RadioCard } from '../CheckoutSection/CheckoutSection';

/** A saved address (its id) or the one typed below for this order. */
export type AddressChoice = number | 'new';

interface AddressSectionProps {
  addresses: Address[];
  loading: boolean;
  choice: AddressChoice | null;
  onChoose: (choice: AddressChoice) => void;
  form: ShippingAddressInput;
  errors: AddressErrors;
  onField: (field: AddressField, value: string) => void;
  /** Save the typed address in the address book too (asks for the password). */
  saveToBook: boolean;
  onSaveToBook: (save: boolean) => void;
  /** The address book is full: the typed address can only be used for this order. */
  bookFull: boolean;
  /** Shown above the list, e.g. "Choose a delivery address". */
  error: string | null;
}

/**
 * Where to deliver: the saved addresses (default preselected) or another address typed for this
 * order only. Shown only when a physical book is ordered.
 */
export default function AddressSection(props: AddressSectionProps) {
  const { addresses, loading, choice, onChoose, error } = props;

  return (
    <CheckoutSection step={1} icon={MapPin} title="Delivery address">
      {error && (
        <View mb={12}>
          <ErrorBanner message={error} />
        </View>
      )}
      {loading ? (
        <YStack gap={8}>
          <Skeleton height={80} radius={10} />
          <Skeleton height={80} radius={10} />
        </YStack>
      ) : (
        <YStack gap={8} role={'radiogroup' as never}>
          {addresses.map((address) => (
            <RadioCard key={address.id} selected={choice === address.id} onPress={() => onChoose(address.id)}>
              <XStack flexWrap="wrap" items="center" columnGap={8} rowGap={4}>
                <Text fontSize={14} fontWeight="600" color="charcoal">
                  {address.recipientName}
                </Text>
                <Text fontSize={14} color="charcoal60">
                  {address.phone}
                </Text>
                {address.isDefault && (
                  <View rounded={4} bg="forest10" px={6} py={1}>
                    <Text fontSize={12} fontWeight="600" color="forest">
                      Default
                    </Text>
                  </View>
                )}
              </XStack>
              <Text mt={2} fontSize={14} color="charcoal70" text="left">
                {address.addressLine}, {formatArea(address)}
              </Text>
            </RadioCard>
          ))}

          <RadioCard selected={choice === 'new'} onPress={() => onChoose('new')}>
            <XStack items="center" gap={8}>
              <Plus size={16} color={colors.forest} />
              <Text fontSize={14} fontWeight="600" color="charcoal">
                {addresses.length === 0 ? 'Enter a delivery address' : 'Deliver to another address'}
              </Text>
            </XStack>
            {choice === 'new' && <NewAddressForm {...props} />}
          </RadioCard>
        </YStack>
      )}
    </CheckoutSection>
  );
}

function NewAddressForm({ form, errors, onField, saveToBook, onSaveToBook, bookFull }: AddressSectionProps) {
  return (
    <YStack mt={12} gap={14} borderTopWidth={1} borderTopColor="charcoal10" pt={14}>
      <FormField label="Recipient name" autoComplete="name" textContentType="name" value={form.recipientName} onChangeText={(v) => onField('recipientName', v)} error={errors.recipientName} />
      <FormField
        label="Phone"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        value={form.phone}
        onChangeText={(v) => onField('phone', v)}
        error={errors.phone}
      />
      <FormField
        label="Street address"
        autoComplete="street-address"
        textContentType="streetAddressLine1"
        placeholder="House number, street"
        value={form.addressLine}
        onChangeText={(v) => onField('addressLine', v)}
        error={errors.addressLine}
      />
      <FormField label="Ward / commune" placeholder="e.g. Phường Bến Nghé" value={form.ward} onChangeText={(v) => onField('ward', v)} error={errors.ward} />
      <FormField label="District" optional placeholder="e.g. Quận 1" value={form.district} onChangeText={(v) => onField('district', v)} error={errors.district} />
      <FormField
        label="Province / city"
        textContentType="addressState"
        placeholder="e.g. Thành phố Hồ Chí Minh"
        value={form.province}
        onChangeText={(v) => onField('province', v)}
        error={errors.province}
      />
      {bookFull ? (
        <Text fontSize={12} color="charcoal50" text="left">
          Your address book is full ({MAX_ADDRESSES} addresses), so this address is used for this order only.
        </Text>
      ) : (
        <View>
          <Checkbox checked={saveToBook} onChange={onSaveToBook}>
            Save to my address book
          </Checkbox>
          <Text ml={30} fontSize={12} color="charcoal50" text="left">
            {saveToBook
              ? 'You will be asked for your password when you place the order.'
              : 'Otherwise it is used for this order only.'}
          </Text>
        </View>
      )}
    </YStack>
  );
}

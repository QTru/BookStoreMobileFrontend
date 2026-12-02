import { Text, View } from 'react-native';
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
        <View style={{ marginBottom: 12 }}>
          <ErrorBanner message={error} />
        </View>
      )}
      {loading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={80} radius={10} />
          <Skeleton height={80} radius={10} />
        </View>
      ) : (
        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          {addresses.map((address) => (
            <RadioCard key={address.id} selected={choice === address.id} onPress={() => onChoose(address.id)}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{address.recipientName}</Text>
                <Text style={{ fontSize: 14, color: colors.charcoal60 }}>{address.phone}</Text>
                {address.isDefault && (
                  <View style={{ borderRadius: 4, backgroundColor: colors.forest10, paddingHorizontal: 6, paddingVertical: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.forest }}>Default</Text>
                  </View>
                )}
              </View>
              <Text style={{ marginTop: 2, fontSize: 14, color: colors.charcoal70 }}>
                {address.addressLine}, {formatArea(address)}
              </Text>
            </RadioCard>
          ))}

          <RadioCard selected={choice === 'new'} onPress={() => onChoose('new')}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Plus size={16} color={colors.forest} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
                {addresses.length === 0 ? 'Enter a delivery address' : 'Deliver to another address'}
              </Text>
            </View>
            {choice === 'new' && <NewAddressForm {...props} />}
          </RadioCard>
        </View>
      )}
    </CheckoutSection>
  );
}

function NewAddressForm({ form, errors, onField, saveToBook, onSaveToBook, bookFull }: AddressSectionProps) {
  return (
    <View style={{ marginTop: 12, gap: 14, borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 14 }}>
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
        <Text style={{ fontSize: 12, color: colors.charcoal50 }}>
          Your address book is full ({MAX_ADDRESSES} addresses), so this address is used for this order only.
        </Text>
      ) : (
        <View>
          <Checkbox checked={saveToBook} onChange={onSaveToBook}>
            Save to my address book
          </Checkbox>
          <Text style={{ marginLeft: 30, fontSize: 12, color: colors.charcoal50 }}>
            {saveToBook
              ? 'You will be asked for your password when you place the order.'
              : 'Otherwise it is used for this order only.'}
          </Text>
        </View>
      )}
    </View>
  );
}

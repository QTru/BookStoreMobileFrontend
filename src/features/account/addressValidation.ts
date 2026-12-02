import type { Address, AddressInput } from '@/types/account.types';

// Same rules as the backend (dto/account/AddressRequest.java), checked before sending.

/** Matches AddressService.MAX_ADDRESSES on the backend. */
export const MAX_ADDRESSES = 10;

export type AddressField = Exclude<keyof AddressInput, 'makeDefault'>;
export type AddressErrors = Partial<Record<AddressField, string | null>>;

const PHONE = /^[0-9+\-\s().]{8,20}$/;

const required = (value: string, label: string, max: number) => {
  const v = value.trim();
  if (!v) return `${label} is required`;
  return v.length > max ? `Use at most ${max} characters` : null;
};

export function validateAddress(input: AddressInput): AddressErrors {
  return {
    recipientName: required(input.recipientName, 'Recipient name', 150),
    phone: !input.phone.trim()
      ? 'Phone number is required'
      : PHONE.test(input.phone.trim())
        ? null
        : 'Enter a valid phone number',
    addressLine: required(input.addressLine, 'Street address', 255),
    ward: required(input.ward, 'Ward / commune', 100),
    district: input.district.trim().length > 100 ? 'Use at most 100 characters' : null,
    province: required(input.province, 'Province / city', 100),
  };
}

/** "ward, district, province", skipping the district when the address has none. */
export const formatArea = (address: Pick<Address, 'ward' | 'district' | 'province'>) =>
  [address.ward, address.district, address.province].filter(Boolean).join(', ');

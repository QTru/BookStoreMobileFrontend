// Mirrors the backend records in dto/account/ (AddressResponse, AddressRequest, UpdateProfileRequest, ...).

/** An address-book entry. District is null for addresses under the two-level units (province + ward). */
export interface Address {
  id: number;
  recipientName: string;
  phone: string;
  province: string;
  district: string | null;
  ward: string;
  addressLine: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressInput {
  recipientName: string;
  phone: string;
  province: string;
  /** Empty means none. */
  district: string;
  ward: string;
  addressLine: string;
  makeDefault: boolean;
}

/** Every change to the account carries the current password, checked by the server. */
export interface PasswordConfirmed {
  currentPassword: string;
}

export interface UpdateProfileRequest extends PasswordConfirmed {
  fullName: string;
  email: string;
  /** Empty clears it. */
  phone: string;
}

export interface ChangePasswordRequest extends PasswordConfirmed {
  newPassword: string;
}

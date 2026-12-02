import { useState } from 'react';
import { Text, View } from 'react-native';
import Button from '@/components/common/Button/Button';
import FormField from '@/components/common/FormField/FormField';
import Modal from '@/components/common/Modal/Modal';
import SelectField from '@/components/common/SelectField/SelectField';
import TextAreaField from '@/components/common/TextAreaField/TextAreaField';
import { adminError, routeFieldError } from '@/features/admin/adminErrors';
import { SUPPLIER_STATUS, SUPPLIER_TYPE } from '@/features/admin/adminLabels';
import { hasErrors, validateSupplier, type SupplierField } from '@/features/admin/adminValidation';
import { useCreateSupplierMutation, useUpdateSupplierMutation } from '@/features/admin/services/adminApi';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { colors } from '@/styles/colors';
import type { AdminSupplier, SupplierInput, SupplierStatus, SupplierType } from '@/types/admin.types';

const FIELDS = ['name', 'type', 'taxCode', 'contactName', 'phone', 'email', 'address', 'status'] as const;

const TYPE_OPTIONS = (Object.keys(SUPPLIER_TYPE) as SupplierType[]).map((t) => ({ value: t, label: SUPPLIER_TYPE[t] }));
const STATUS_OPTIONS = (Object.keys(SUPPLIER_STATUS) as SupplierStatus[]).map((s) => ({
  value: s,
  label: SUPPLIER_STATUS[s].label,
}));

/**
 * Add or edit a supplier in a bottom sheet. Used by the Suppliers page and, to add one on the spot, by the stock
 * receipt form (which passes {@link onSaved} to select the new supplier).
 */
export default function SupplierDialog({
  open,
  supplier,
  onClose,
  onSaved,
}: {
  open: boolean;
  /** The supplier to edit; null to add one. */
  supplier: AdminSupplier | null;
  onClose: () => void;
  /** Called with the saved supplier, before the dialog closes. */
  onSaved?: (saved: AdminSupplier) => void;
}) {
  return (
    <Modal open={open} title={supplier ? 'Edit supplier' : 'Add supplier'} onClose={onClose} variant="sheet">
      {open && <SupplierForm key={supplier?.id ?? 'new'} supplier={supplier} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function SupplierForm({
  supplier,
  onClose,
  onSaved,
}: {
  supplier: AdminSupplier | null;
  onClose: () => void;
  onSaved?: (saved: AdminSupplier) => void;
}) {
  const dispatch = useAppDispatch();
  const [create, { isLoading: creating }] = useCreateSupplierMutation();
  const [save, { isLoading: saving }] = useUpdateSupplierMutation();
  const [form, setForm] = useState<SupplierInput>({
    name: supplier?.name ?? '',
    type: supplier?.type ?? 'PUBLISHER',
    taxCode: supplier?.taxCode ?? '',
    contactName: supplier?.contactName ?? '',
    phone: supplier?.phone ?? '',
    email: supplier?.email ?? '',
    address: supplier?.address ?? '',
    status: supplier?.status ?? 'ACTIVE',
  });
  const [errors, setErrors] = useState<Partial<Record<SupplierField, string | null>>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const change = <K extends keyof SupplierInput>(key: K, value: SupplierInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: null }));
  };
  const text = (key: Exclude<keyof SupplierInput, 'type' | 'status'>) => ({
    value: form[key],
    error: errors[key],
    onChangeText: (value: string) => change(key, value),
  });

  const submit = async () => {
    const next = validateSupplier(form);
    setErrors(next);
    setBanner(null);
    if (hasErrors(next)) return;
    const body: SupplierInput = {
      ...form,
      name: form.name.trim(),
      taxCode: form.taxCode.trim(),
      contactName: form.contactName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
    };
    try {
      const saved = supplier ? await save({ id: supplier.id, ...body }).unwrap() : await create(body).unwrap();
      dispatch(showToast({ message: supplier ? 'Supplier saved.' : `Supplier ${saved.name} was added.` }));
      onSaved?.(saved);
      onClose();
    } catch (caught) {
      setBanner(routeFieldError(adminError(caught), FIELDS, (f, m) => setErrors((e) => ({ ...e, [f]: m }))));
    }
  };

  return (
    <View style={{ gap: 16 }}>
      {banner && (
        <Text
          accessibilityRole="alert"
          style={{ borderRadius: 8, backgroundColor: colors.red50, padding: 12, fontSize: 14, color: colors.red700 }}
        >
          {banner}
        </Text>
      )}
      <FormField label="Name" maxLength={200} autoComplete="organization" {...text('name')} />
      <SelectField
        label="Type"
        value={form.type}
        options={TYPE_OPTIONS}
        error={errors.type}
        onValueChange={(v) => change('type', v as SupplierType)}
      />
      <FormField
        label="Tax code"
        optional
        maxLength={14}
        placeholder="0312345678"
        keyboardType="number-pad"
        {...text('taxCode')}
      />
      <FormField label="Contact person" optional maxLength={150} autoComplete="name" {...text('contactName')} />
      <FormField label="Phone" optional maxLength={20} keyboardType="phone-pad" autoComplete="tel" {...text('phone')} />
      <FormField
        label="Email"
        optional
        maxLength={255}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        {...text('email')}
      />
      <TextAreaField label="Address" optional rows={2} maxLength={300} {...text('address')} />
      <SelectField
        label="Status"
        value={form.status}
        options={STATUS_OPTIONS}
        error={errors.status}
        onValueChange={(v) => change('status', v as SupplierStatus)}
        hint={form.status === 'INACTIVE' ? 'Not offered for new receipts.' : 'Offered when receiving stock.'}
      />
      {supplier && form.status === 'INACTIVE' && supplier.draftCount > 0 && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ borderRadius: 8, backgroundColor: colors.amber400 + '33', padding: 12, fontSize: 14, color: '#92400e' }}
        >
          {supplier.draftCount} draft {supplier.draftCount === 1 ? 'receipt' : 'receipts'} of this supplier cannot be
          confirmed until it is active again.
        </Text>
      )}
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
        <Button variant="outline" onPress={onClose}>
          Cancel
        </Button>
        <Button onPress={() => void submit()} loading={creating || saving}>
          {supplier ? 'Save' : 'Add supplier'}
        </Button>
      </View>
    </View>
  );
}

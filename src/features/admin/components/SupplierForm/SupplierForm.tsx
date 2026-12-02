import { useState, type SubmitEvent } from 'react';
import FormField from '@/components/common/FormField/FormField';
import Modal from '@/components/common/Modal/Modal';
import SelectField from '@/components/common/SelectField/SelectField';
import TextAreaField from '@/components/common/TextAreaField/TextAreaField';
import { adminError, routeFieldError } from '@/features/admin/adminErrors';
import { SUPPLIER_STATUS, SUPPLIER_TYPE } from '@/features/admin/adminLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import { hasErrors, validateSupplier, type SupplierField } from '@/features/admin/adminValidation';
import { useCreateSupplierMutation, useUpdateSupplierMutation } from '@/features/admin/services/adminApi';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import type { AdminSupplier, SupplierInput, SupplierStatus, SupplierType } from '@/types/admin.types';

const FIELDS = ['name', 'type', 'taxCode', 'contactName', 'phone', 'email', 'address', 'status'] as const;

/**
 * Add or edit a supplier in a dialog. Used by the Suppliers page and, to add one on the spot, by the stock receipt
 * form (which passes {@link onSaved} to select the new supplier).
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
    <Modal open={open} title={supplier ? 'Edit supplier' : 'Add supplier'} onClose={onClose} size="max-w-lg">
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
    onChange: (event: { target: { value: string } }) => change(key, event.target.value),
  });

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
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
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
      {banner && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {banner}
        </p>
      )}
      <FormField label="Name" maxLength={200} autoFocus {...text('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Type"
          value={form.type}
          error={errors.type}
          onChange={(e) => change('type', e.target.value as SupplierType)}
        >
          {(Object.keys(SUPPLIER_TYPE) as SupplierType[]).map((t) => (
            <option key={t} value={t}>
              {SUPPLIER_TYPE[t]}
            </option>
          ))}
        </SelectField>
        <FormField
          label="Tax code"
          optional
          maxLength={14}
          placeholder="0312345678"
          inputMode="numeric"
          {...text('taxCode')}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Contact person" optional maxLength={150} {...text('contactName')} />
        <FormField label="Phone" optional maxLength={20} inputMode="tel" {...text('phone')} />
      </div>
      <FormField label="Email" optional maxLength={255} type="email" {...text('email')} />
      <TextAreaField label="Address" optional rows={2} maxLength={300} {...text('address')} />
      <SelectField
        label="Status"
        value={form.status}
        error={errors.status}
        onChange={(e) => change('status', e.target.value as SupplierStatus)}
        hint={form.status === 'INACTIVE' ? 'Not offered for new receipts.' : 'Offered when receiving stock.'}
      >
        {(Object.keys(SUPPLIER_STATUS) as SupplierStatus[]).map((s) => (
          <option key={s} value={s}>
            {SUPPLIER_STATUS[s].label}
          </option>
        ))}
      </SelectField>
      {supplier && form.status === 'INACTIVE' && supplier.draftCount > 0 && (
        <p role="status" className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
          {supplier.draftCount} draft {supplier.draftCount === 1 ? 'receipt' : 'receipts'} of this supplier cannot be
          confirmed until it is active again.
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={buttonClass.secondary}>
          Cancel
        </button>
        <button type="submit" disabled={creating || saving} className={buttonClass.primary}>
          {supplier ? 'Save' : 'Add supplier'}
        </button>
      </div>
    </form>
  );
}

import { useState, type SubmitEvent } from 'react';
import { Loader2, Search } from 'lucide-react';
import FormField from '@/components/common/FormField/FormField';
import Modal from '@/components/common/Modal/Modal';
import { adminError } from '@/features/admin/adminErrors';
import { buttonClass } from '@/features/admin/adminStyles';
import { useCreateShipmentMutation, useGetAssignableItemsQuery } from '@/features/admin/services/adminApi';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';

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
    <Modal open={open} title="Add shipment" onClose={onClose} size="max-w-lg">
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

  const find = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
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
    <div className="space-y-4">
      <form onSubmit={find} className="flex items-end gap-2">
        <div className="flex-1">
          <FormField
            label="Order code"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="ORD202600001"
            maxLength={30}
            autoFocus
            autoComplete="off"
          />
        </div>
        <button type="submit" disabled={typed.trim() === '' || isFetching} className={buttonClass.secondary}>
          {isFetching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          Find items
        </button>
      </form>

      {banner && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {banner}
        </p>
      )}
      {notFound && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          There is no order {code}.
        </p>
      )}

      {items && items.length === 0 && (
        <p role="status" className="rounded-md bg-charcoal/5 p-3 text-sm text-charcoal/70">
          Every physical item of {code} is already in a package.
        </p>
      )}
      {items && items.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Items waiting for a package</legend>
          <ul className="divide-y divide-charcoal/10 rounded-lg ring-1 ring-charcoal/10">
            {items.map((item) => (
              <li key={item.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={picked.includes(item.id)}
                    onChange={(e) =>
                      setPicked((p) => (e.target.checked ? [...p, item.id] : p.filter((id) => id !== item.id)))
                    }
                    className="size-4 accent-forest"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{item.productTitle}</span>
                    <span className="text-xs text-charcoal/60">{item.sku}</span>
                  </span>
                  <span className="shrink-0 font-semibold">× {item.quantity}</span>
                </label>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setPicked(picked.length === items.length ? [] : items.map((i) => i.id))}
            className="mt-2 text-xs font-semibold text-forest hover:underline"
          >
            {picked.length === items.length ? 'Clear selection' : 'Select all'}
          </button>
        </fieldset>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={buttonClass.secondary}>
          Cancel
        </button>
        <button
          type="button"
          disabled={creating || picked.length === 0}
          onClick={() => void submit()}
          className={buttonClass.primary}
        >
          {creating && <Loader2 size={16} className="animate-spin" />}
          Add shipment
        </button>
      </div>
    </div>
  );
}

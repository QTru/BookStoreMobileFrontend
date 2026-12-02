import { useState, type SubmitEvent } from 'react';
import Modal from '@/components/common/Modal/Modal';
import FormField from '@/components/common/FormField/FormField';
import { adminError } from '../../adminErrors';
import { buttonClass } from '../../adminStyles';

/** Quick "new author" / "new publisher" from the product form; resolves with the created option. */
export default function NameDialog({
  open,
  title,
  label,
  onClose,
  create,
}: {
  open: boolean;
  title: string;
  label: string;
  onClose: () => void;
  /** Creates it (throws the request error); the dialog closes on success. */
  create: (name: string) => Promise<unknown>;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} size="max-w-sm">
      {open && <NameForm label={label} onClose={onClose} create={create} />}
    </Modal>
  );
}

function NameForm({
  label,
  onClose,
  create,
}: {
  label: string;
  onClose: () => void;
  create: (name: string) => Promise<unknown>;
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return setError(`${label} is required`);
    if (name.trim().length > 150) return setError('Use at most 150 characters');
    setBusy(true);
    try {
      await create(name.trim());
      onClose();
    } catch (caught) {
      setError(adminError(caught).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
      <FormField
        label={label}
        value={name}
        maxLength={150}
        onChange={(e) => {
          setName(e.target.value);
          setError(null);
        }}
        error={error}
      />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className={buttonClass.secondary}>
          Cancel
        </button>
        <button type="submit" disabled={busy} className={buttonClass.primary}>
          Add
        </button>
      </div>
    </form>
  );
}

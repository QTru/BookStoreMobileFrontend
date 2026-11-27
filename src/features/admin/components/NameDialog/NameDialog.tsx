import { useState } from 'react';
import { XStack, YStack } from 'tamagui';
import Modal from '@/components/common/Modal/Modal';
import FormField from '@/components/common/FormField/FormField';
import Button from '@/components/common/Button/Button';
import { adminError } from '@/features/admin/adminErrors';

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
    <Modal open={open} title={title} onClose={onClose}>
      {open && <NameForm label={label} onClose={onClose} create={create} />}
    </Modal>
  );
}

function NameForm({ label, onClose, create }: { label: string; onClose: () => void; create: (name: string) => Promise<unknown> }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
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
    <YStack gap={16}>
      <FormField
        label={label}
        value={name}
        maxLength={150}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        error={error}
      />
      <XStack justify="flex-end" gap={8}>
        <Button variant="outline" onPress={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button onPress={() => void submit()} loading={busy}>
          Add
        </Button>
      </XStack>
    </YStack>
  );
}

import { useState } from 'react';
import { View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import Modal from '@/components/common/Modal/Modal';
import FormField from '@/components/common/FormField/FormField';
import Button from '@/components/common/Button/Button';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import { colors } from '@/styles/colors';

export interface PasswordRequest {
  /** What is being confirmed, e.g. "Save profile changes". */
  title: string;
  confirmLabel: string;
  /** Destructive actions (delete) get a red button. */
  danger?: boolean;
  /** Sends the change with the password; throws the request error (RTK Query unwrap()). */
  run: (password: string) => Promise<unknown>;
  /** Errors other than a wrong password (e.g. 409 email taken) go back to the form that asked. */
  onError?: (error: QueryError) => void;
}

interface ConfirmPasswordDialogProps {
  request: PasswordRequest | null;
  onClose: () => void;
}

/**
 * "Confirm it's you": every account change is sent with the current password. A wrong password
 * stays in the dialog; any other error closes it and is handed back to the caller.
 */
export default function ConfirmPasswordDialog({ request, onClose }: ConfirmPasswordDialogProps) {
  return (
    <Modal
      open={request !== null}
      title="Confirm it's you"
      description={request ? `${request.title}: enter your current password to continue.` : undefined}
      onClose={onClose}
    >
      {/* Keyed so the password is wiped whenever the dialog opens again. */}
      {request && <PasswordForm key={request.title} request={request} onClose={onClose} />}
    </Modal>
  );
}

function PasswordForm({ request, onClose }: { request: PasswordRequest; onClose: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!password) {
      setError('Enter your current password');
      return;
    }
    setBusy(true);
    try {
      await request.run(password);
      onClose();
    } catch (caught) {
      const queryError = toQueryError(caught as QueryError) ?? { status: 0, message: 'Something went wrong' };
      setBusy(false);
      if (queryError.parameter === 'currentPassword') {
        setError(queryError.message);
        setPassword('');
        return;
      }
      onClose();
      request.onError?.(queryError);
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <FormField
        label="Current password"
        password
        autoComplete="current-password"
        textContentType="password"
        autoFocus
        returnKeyType="go"
        onSubmitEditing={() => void handleSubmit()}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setError(null);
        }}
        error={error}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
        <Button variant="ghost" onPress={onClose}>
          Cancel
        </Button>
        <Button
          variant={request.danger ? 'danger' : 'primary'}
          loading={busy}
          onPress={() => void handleSubmit()}
          icon={<ShieldCheck size={16} color={colors.white} />}
        >
          {request.confirmLabel}
        </Button>
      </View>
    </View>
  );
}

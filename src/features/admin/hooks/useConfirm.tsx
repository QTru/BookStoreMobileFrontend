import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Modal from '@/components/common/Modal/Modal';
import Button from '@/components/common/Button/Button';
import { colors } from '@/styles/colors';

export interface ConfirmRequest {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Throws to keep the dialog open (the caller shows the error). */
  run: () => Promise<unknown>;
}

/** "Are you sure?" dialog: open it with `ask(request)`, render `dialog` once in the screen. */
export function useConfirm() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => {
    if (!busy) setRequest(null);
  };
  const confirm = async () => {
    if (!request) return;
    setBusy(true);
    try {
      await request.run();
      setRequest(null);
    } catch {
      // the caller reported it
    } finally {
      setBusy(false);
    }
  };
  const dialog = (
    <Modal open={request !== null} title={request?.title ?? ''} onClose={close}>
      {request && (
        <>
          {typeof request.message === 'string' ? (
            <Text style={{ fontSize: 14, color: colors.charcoal70 }}>{request.message}</Text>
          ) : (
            request.message
          )}
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="outline" onPress={close} disabled={busy}>
              Cancel
            </Button>
            <Button variant={request.danger ? 'danger' : 'primary'} onPress={() => void confirm()} loading={busy}>
              {request.confirmLabel}
            </Button>
          </View>
        </>
      )}
    </Modal>
  );
  return { ask: setRequest, dialog };
}

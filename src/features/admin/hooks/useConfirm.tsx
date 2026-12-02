import { useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '@/components/common/Modal/Modal';
import { buttonClass } from '../adminStyles';

export interface ConfirmRequest {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Throws to keep the dialog open (the caller shows the error). */
  run: () => Promise<unknown>;
}

/** "Are you sure?" dialog: open it with `ask(request)`, render `dialog` once. */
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
    <Modal open={request !== null} title={request?.title ?? ''} onClose={close} size="max-w-sm">
      {request && (
        <>
          <div className="text-sm text-charcoal/70">{request.message}</div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} className={buttonClass.secondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void confirm()}
              disabled={busy}
              className={request.danger ? buttonClass.danger : buttonClass.primary}
            >
              {busy && <Loader2 size={16} className="animate-spin" />}
              {request.confirmLabel}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
  return { ask: setRequest, dialog };
}

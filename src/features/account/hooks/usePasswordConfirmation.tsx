import { useState } from 'react';
import ConfirmPasswordDialog, { type PasswordRequest } from '../components/ConfirmPasswordDialog/ConfirmPasswordDialog';

/**
 * Asks for the current password before an account change is sent.
 * Render `dialog` once; call `ask({ title, confirmLabel, run })` from a save / delete button.
 */
export function usePasswordConfirmation() {
  const [request, setRequest] = useState<PasswordRequest | null>(null);
  const dialog = <ConfirmPasswordDialog request={request} onClose={() => setRequest(null)} />;
  return { ask: setRequest, dialog };
}

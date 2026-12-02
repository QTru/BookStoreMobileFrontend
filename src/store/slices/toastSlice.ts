import { createSlice, nanoid, type PayloadAction, type UnknownAction } from '@reduxjs/toolkit';

/**
 * A toast's button. Kept serializable (Redux state): either a route to open or a plain Redux
 * action to dispatch (e.g. restoreItem for "Undo").
 */
export type ToastAction = { label: string } & ({ to: string } | { dispatch: UnknownAction });

export interface Toast {
  id: string;
  message: string;
  tone: 'info' | 'warning';
  action?: ToastAction;
}

const MAX_TOASTS = 3;

const toastSlice = createSlice({
  name: 'toast',
  initialState: { toasts: [] as Toast[] },
  reducers: {
    showToast: {
      reducer(state, action: PayloadAction<Toast>) {
        state.toasts.push(action.payload);
        if (state.toasts.length > MAX_TOASTS) state.toasts.shift();
      },
      prepare: (toast: Omit<Toast, 'id' | 'tone'> & { tone?: Toast['tone'] }) => ({
        payload: { tone: 'info' as const, ...toast, id: nanoid() },
      }),
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { showToast, dismissToast } = toastSlice.actions;
export const toastReducer = toastSlice.reducer;
export const selectToasts = (state: { toast: { toasts: Toast[] } }) => state.toast.toasts;

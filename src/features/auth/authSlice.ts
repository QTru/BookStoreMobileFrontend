import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthUser } from '@/types/auth.types';

export interface AuthState {
  token: string | null;
  /** ISO instant; the token is dropped once it has passed. */
  expiresAt: string | null;
  user: AuthUser | null;
  /** "Remember me": keep the session in secure storage (else it is forgotten when the app closes). */
  remember: boolean;
  /** Set by the Log out button (not by an expired token), so account pages go home, not to login. */
  loggedOutByUser: boolean;
}

export const signedOut: AuthState = {
  token: null,
  expiresAt: null,
  user: null,
  remember: true,
  loggedOutByUser: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState: signedOut,
  reducers: {
    loggedIn(_state, action: PayloadAction<{ token: string; expiresAt: string; user: AuthUser; remember: boolean }>) {
      return { ...action.payload, loggedOutByUser: false };
    },
    /** Fresh account data from GET /api/auth/me. */
    userLoaded(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload;
    },
    /**
     * Client-side only: a JWT cannot be revoked, the app just forgets it. The cart on this device is
     * emptied (cartSync.ts); the account's cart stays saved on the server for the next login.
     */
    logout(_state, action: PayloadAction<{ byUser: boolean } | undefined>) {
      return { ...signedOut, loggedOutByUser: action.payload?.byUser ?? false };
    },
  },
});

export const { loggedIn, userLoaded, logout } = authSlice.actions;
export const authReducer = authSlice.reducer;

type WithAuth = { auth: AuthState };
export const selectToken = (state: WithAuth) => state.auth.token;
export const selectUser = (state: WithAuth) => state.auth.user;
export const selectIsLoggedIn = (state: WithAuth) => state.auth.token !== null;
export const selectLoggedOutByUser = (state: WithAuth) => state.auth.loggedOutByUser;

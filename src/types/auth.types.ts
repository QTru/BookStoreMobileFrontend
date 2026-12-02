// Mirrors the backend records dto/AccountResponse.java and dto/AuthResponse.java.

export type Role = 'CUSTOMER' | 'ADMIN';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  status: 'ACTIVE' | 'DISABLED';
  createdAt: string;
  lastLoginAt: string | null;
}

/** POST /api/auth/login and /api/auth/register. */
export interface AuthResponse {
  /** Send as "Authorization: Bearer <token>". */
  token: string;
  /** ISO instant. */
  expiresAt: string;
  account: AuthUser;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  /** Optional; omitted when empty. */
  phone?: string;
  password: string;
}

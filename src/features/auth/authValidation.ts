// Same rules as the backend (dto/RegisterRequest.java, dto/LoginRequest.java), checked before sending.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9+\-\s().]{8,20}$/;

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return 'Email is required';
  if (value.length > 255 || !EMAIL.test(value)) return 'Enter a valid email address';
  return null;
}

export function validateNewPassword(password: string): string | null {
  if (!password) return 'Password is required';
  if (password.length < 8 || password.length > 64) return 'Use 8 to 64 characters';
  // BCrypt only reads 72 bytes; long accented passwords can exceed that before 64 characters.
  if (new TextEncoder().encode(password).length > 72) return 'This password is too long';
  return null;
}

export function validateFullName(name: string): string | null {
  const value = name.trim();
  if (!value) return 'Full name is required';
  if (value.length > 150) return 'Use at most 150 characters';
  return null;
}

export function validatePhone(phone: string): string | null {
  const value = phone.trim();
  if (!value) return null; // optional
  return PHONE.test(value) ? null : 'Enter a valid phone number';
}

/** 0–4 for the strength bar: length, mixed case, digit, symbol. */
export function passwordStrength(password: string): number {
  if (password.length < 8) return password ? 1 : 0;
  let score = 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 14) score++;
  return Math.min(score, 4);
}

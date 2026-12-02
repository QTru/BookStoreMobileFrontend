import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartLine } from '@/types/cart.types';

/** Bump the version when CartLine changes shape; old data is then ignored. */
export const CART_STORAGE_KEY = 'bookstore.cart.v1';

const isCartLine = (value: unknown): value is CartLine => {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    Number.isInteger(line.variantId) &&
    typeof line.slug === 'string' &&
    line.slug !== '' &&
    Number.isInteger(line.quantity) &&
    (line.quantity as number) > 0 &&
    typeof line.addedAt === 'number'
  );
};

/** Cart lines from saved text: the valid ones, one per edition. */
export function parseCart(text: string | null): CartLine[] {
  try {
    if (!text) return [];
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<number>();
    return parsed.filter((l): l is CartLine => isCartLine(l) && !seen.has(l.variantId) && !!seen.add(l.variantId));
  } catch {
    return [];
  }
}

/** Saved guest cart lines; an empty cart when storage is unavailable or the data is not valid. */
export async function loadCart(): Promise<CartLine[]> {
  try {
    return parseCart(await AsyncStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

export async function saveCart(lines: CartLine[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Storage full: the cart still works for this session.
  }
}

/** The applied voucher code lives under its own key, so the saved cart lines keep their format. */
export const VOUCHER_STORAGE_KEY = 'bookstore.voucher.v1';

export async function loadVoucher(): Promise<string | null> {
  try {
    const text = await AsyncStorage.getItem(VOUCHER_STORAGE_KEY);
    return text && /^[A-Za-z0-9_-]{1,50}$/.test(text) ? text.toUpperCase() : null;
  } catch {
    return null;
  }
}

export async function saveVoucher(code: string | null): Promise<void> {
  try {
    if (code) await AsyncStorage.setItem(VOUCHER_STORAGE_KEY, code);
    else await AsyncStorage.removeItem(VOUCHER_STORAGE_KEY);
  } catch {
    // Storage unavailable: the voucher still applies for this session.
  }
}

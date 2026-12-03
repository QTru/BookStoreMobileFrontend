/**
 * Backend origin. Set EXPO_PUBLIC_API_BASE_URL (in .env or in the EAS build profile), e.g. an https tunnel.
 * The default reaches the host machine from the Android emulator; a real phone needs the LAN IP or a tunnel.
 */
export const API_BASE_URL: string = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://10.0.2.2:8080';

/** RTK Query: seconds a result stays cached after the last component using it unmounts. */
export const CACHE_LIFETIME_SEC = 300;

/** Filter options (categories, publishers, authors) rarely change, so keep them longer. */
export const FILTERS_CACHE_SEC = 3600;

/** How often the catalogue refreshes itself while the app is in the foreground. */
export const CATALOGUE_POLL_MS = 60_000;

/** One request gives up after this long (it is then retried, see services/retry.ts). */
export const API_TIMEOUT_MS = 10_000;

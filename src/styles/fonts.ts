import { Platform } from 'react-native';

/** Serif family for headings (the web uses Lora). Georgia on iOS, the system serif on Android. */
export const serifFont = Platform.select({ ios: 'Georgia', default: 'serif' });

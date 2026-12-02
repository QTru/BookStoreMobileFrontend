import { defaultConfig } from '@tamagui/config/v6';
import { createTamagui } from 'tamagui';

// Brand colours of the web app (paper, forest, charcoal, accent) are added to the theme later.
export const tamaguiConfig = createTamagui(defaultConfig);

export type Conf = typeof tamaguiConfig;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends Conf {}
}

export default tamaguiConfig;

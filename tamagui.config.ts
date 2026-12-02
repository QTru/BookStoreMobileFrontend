import { animationsReanimated } from '@tamagui/config/animations-reanimated';
import { defaultConfig } from '@tamagui/config/v6';
import { createTamagui } from 'tamagui';
import { colors } from './src/styles/colors';

/**
 * Brand palette as Tamagui colour tokens (paper, forest, charcoal, accent and their tints, plus the status
 * shades the UI uses). `src/styles/colors.ts` stays the single source of the values; screens still importing
 * it keep working while they move to tokens, one screen at a time.
 */
const brandColors = { ...colors };

/** The light theme: page background, text, borders, and the brand names as theme values. */
const lightTheme = {
  ...defaultConfig.themes.light,
  background: colors.paper,
  backgroundHover: colors.forest05,
  backgroundPress: colors.forest10,
  backgroundFocus: colors.forest05,
  color: colors.charcoal,
  colorHover: colors.charcoal,
  colorPress: colors.charcoal,
  colorFocus: colors.charcoal,
  borderColor: colors.charcoal10,
  borderColorHover: colors.charcoal20,
  borderColorPress: colors.charcoal20,
  borderColorFocus: colors.forest40,
  placeholderColor: colors.charcoal50,
  ...brandColors,
};

export const tamaguiConfig = createTamagui({
  ...defaultConfig,
  // Reanimated driver: `animation="quick"` etc. on a Tamagui component runs on the UI thread.
  animations: animationsReanimated,
  tokens: {
    ...defaultConfig.tokens,
    color: { ...defaultConfig.tokens.color, ...brandColors },
  },
  themes: { ...defaultConfig.themes, light: lightTheme },
});

export type Conf = typeof tamaguiConfig;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends Conf {}
}

export default tamaguiConfig;

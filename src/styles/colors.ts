/** Brand colours of the web app (src/styles/globals.css) plus the Tailwind shades its UI uses. */
export const colors = {
  paper: '#faf8f5',
  forest: '#1e3f3b',
  charcoal: '#1f2937',
  accent: '#d97736',
  white: '#ffffff',

  // charcoal at 10 / 20 / 50 / 60 / 70 % opacity (borders, muted text)
  charcoal10: 'rgba(31,41,55,0.10)',
  charcoal20: 'rgba(31,41,55,0.20)',
  charcoal50: 'rgba(31,41,55,0.50)',
  charcoal60: 'rgba(31,41,55,0.60)',
  charcoal70: 'rgba(31,41,55,0.70)',
  // forest tints (hover / selected backgrounds)
  forest05: 'rgba(30,63,59,0.05)',
  forest10: 'rgba(30,63,59,0.10)',
  forest40: 'rgba(30,63,59,0.40)',
  forest60: 'rgba(30,63,59,0.60)',
  // paper text on dark backgrounds
  paper60: 'rgba(250,248,245,0.60)',
  paper70: 'rgba(250,248,245,0.70)',
  overlay: 'rgba(31,41,55,0.50)',

  // status colours (Tailwind red / green / amber / emerald)
  red50: '#fef2f2',
  red400: '#f87171',
  red600: '#dc2626',
  red700: '#b91c1c',
  green50: '#f0fdf4',
  green600: '#16a34a',
  green700: '#15803d',
  amber50: '#fffbeb',
  amber400: '#fbbf24',
  amber500: '#f59e0b',
  amber700: '#b45309',
  emerald400: '#34d399',
  emerald500: '#10b981',
} as const;

export type ColorName = keyof typeof colors;

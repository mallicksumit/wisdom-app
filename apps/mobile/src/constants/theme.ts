/**
 * Design tokens. The app should feel like opening a beautifully printed book:
 * warm paper, ink, and a single saffron-gold accent. See DESIGN_SYSTEM.md.
 */
import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1F1B16',
    textSecondary: '#6B6258',
    background: '#F6F1E7',
    surface: '#FFFCF6',
    surfaceAlt: '#EFE7D8',
    border: '#E2D8C6',
    accent: '#B5651D',
    accentSoft: '#F3E0C7',
    onAccent: '#FFFFFF',
    premium: '#7A5C1E',
  },
  dark: {
    text: '#F3ECE0',
    textSecondary: '#B7AC9C',
    background: '#16130F',
    surface: '#201C17',
    surfaceAlt: '#2A251E',
    border: '#3A3329',
    accent: '#E39A52',
    accentSoft: '#3A2A1A',
    onAccent: '#16130F',
    premium: '#E2C27A',
  },
} as const;

export type Palette = { [K in keyof typeof Colors.light]: string };
export type ThemeColor = keyof Palette;

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', mono: 'ui-monospace' },
  web: { sans: 'var(--font-display)', serif: 'var(--font-serif)', mono: 'var(--font-mono)' },
  default: { sans: 'normal', serif: 'serif', mono: 'monospace' },
});

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const Radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;
export const MaxContentWidth = 720;

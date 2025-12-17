import { colors } from './colors';

export const theme = {
  colors,
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
  },
  typography: {
    title: 28,
    heading: 22,
    subheading: 18,
    body: 16,
    small: 14,
  },
};

export type Theme = typeof theme;

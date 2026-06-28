export const Colors = {
  // Primary - Electric Blue
  primary: {
    50: '#e6f0ff',
    100: '#b3d1ff',
    200: '#80b3ff',
    300: '#4d94ff',
    400: '#1a75ff',
    500: '#0057e6',
    600: '#0044b3',
    700: '#003380',
    800: '#00224d',
    900: '#001133',
  },
  // Secondary - Neon Cyan
  secondary: {
    50: '#e0fbff',
    100: '#b3f5ff',
    200: '#80efff',
    300: '#4de9ff',
    400: '#1ae3ff',
    500: '#00ccdd',
    600: '#00a3b3',
    700: '#007a8a',
    800: '#005266',
    900: '#002933',
  },
  // Accent - Amber/Gold
  accent: {
    50: '#fff8e0',
    100: '#ffed80',
    200: '#ffe24d',
    300: '#ffd71a',
    400: '#ffcc00',
    500: '#e6b800',
    600: '#b39000',
    700: '#806600',
    800: '#4d3d00',
    900: '#261900',
  },
  // Success - Green
  success: {
    50: '#e0ffe6',
    100: '#b3ffc4',
    200: '#80ffa3',
    300: '#4dff82',
    400: '#1aff61',
    500: '#00e64d',
    600: '#00b33a',
    700: '#00802a',
    800: '#004d1a',
    900: '#00260d',
  },
  // Warning - Orange
  warning: {
    50: '#fff0e0',
    100: '#ffd1b3',
    200: '#ffb380',
    300: '#ff944d',
    400: '#ff751a',
    500: '#e65c00',
    600: '#b34700',
    700: '#803300',
    800: '#4d2000',
    900: '#260f00',
  },
  // Error - Red
  error: {
    50: '#ffe0e0',
    100: '#ffb3b3',
    200: '#ff8080',
    300: '#ff4d4d',
    400: '#ff1a1a',
    500: '#e60000',
    600: '#b30000',
    700: '#800000',
    800: '#4d0000',
    900: '#260000',
  },
  // Neutral - Dark theme
  neutral: {
    0: '#000000',
    50: '#0a0a0f',
    100: '#14141f',
    200: '#1e1e2e',
    300: '#28283d',
    400: '#32324c',
    500: '#3c3c5b',
    600: '#505075',
    700: '#6e6e8e',
    800: '#9a9ab5',
    900: '#c8c8d8',
    950: '#f0f0f5',
  },
  // Glassmorphism
  glass: {
    background: 'rgba(20, 20, 31, 0.6)',
    border: 'rgba(255, 255, 255, 0.08)',
    highlight: 'rgba(255, 255, 255, 0.05)',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

export const FontSizes = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
  title: 34,
  hero: 42,
};

export const Shadows = {
  glow: {
    primary: { shadowColor: Colors.primary[400], shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
    secondary: { shadowColor: Colors.secondary[400], shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
    accent: { shadowColor: Colors.accent[400], shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
  },
  card: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
};

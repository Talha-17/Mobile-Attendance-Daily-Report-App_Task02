// src/utils/theme.js
export const colors = {
  // Primary brand
  primary: '#1E6FD9',
  primaryDark: '#1557B0',
  primaryLight: '#4A90E2',

  // Background
  bgDark: '#0A1628',
  bgCard: '#112240',
  bgCardLight: '#1A2F50',

  // Text
  textPrimary: '#F0F4FF',
  textSecondary: '#8AA3C8',
  textMuted: '#4A6080',

  // Status
  success: '#22C55E',
  successDark: '#16A34A',
  successBg: 'rgba(34,197,94,0.12)',
  warning: '#F59E0B',
  warningBg: 'rgba(245,158,11,0.12)',
  danger: '#EF4444',
  dangerBg: 'rgba(239,68,68,0.12)',
  info: '#38BDF8',
  infoBg: 'rgba(56,189,248,0.12)',

  // Borders
  border: '#1E3A5F',
  borderLight: '#2A4D7A',

  // Offline indicator
  offline: '#F59E0B',
  online: '#22C55E',

  white: '#FFFFFF',
  black: '#000000',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

export const typography = {
  h1: { fontSize: 28, fontWeight: '700', color: colors.textPrimary },
  h2: { fontSize: 22, fontWeight: '700', color: colors.textPrimary },
  h3: { fontSize: 18, fontWeight: '600', color: colors.textPrimary },
  body: { fontSize: 15, fontWeight: '400', color: colors.textPrimary },
  caption: { fontSize: 12, fontWeight: '400', color: colors.textSecondary },
  label: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
};

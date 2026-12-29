import type { Level } from './data/types';

// Design tokens from DEVELOPER_HANDOFF.md section 6.
export const colors = {
  background: '#F3F8FB',
  card: '#FFFFFF',
  divider: '#E1ECF2',
  text: '#1F2A33',
  muted: '#5B6B75',
  primary: '#1F6E9C',
  sky: '#8FD3F4',
  lightSky: '#DFF3FC',
  blindBar: '#F26D5B',
  stripe: '#CFE0EA',
  critical: '#C8402B',
  warning: '#B45309',
  fault: '#6D28D9',
  ok: '#2E7D5B',
  white: '#FFFFFF',
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const radius = { card: 20, button: 14 } as const;

export const levelColor: Record<Level, string> = {
  critical: colors.critical,
  warning: colors.warning,
  fault: colors.fault,
  info: colors.primary,
};

import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const DREVO_COLORS = {
  // Brand & Primary Surfaces
  canvas: '#F6F7FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F0F2F7',
  well: '#E9ECF3',
  disabledWell: '#EEF0F5',
  white: '#FFFFFF',

  // Hairlines & Borders
  border: '#E4E7EF',
  borderStrong: '#C9CEDB',
  line: '#E4E7EF',

  // Typography Ink Hierarchy
  ink: '#0A1230',
  inkSecondary: '#3D4466',
  inkMuted: '#5F6582',
  inkSoft: '#3D4466',
  muted: '#5F6582',

  // Primary Cobalt
  cobalt: '#0044FC',
  cobaltDeep: '#0030B8',
  cobaltLight: '#2F63FF',
  cobaltGradientEnd: '#3366FF',
  cobaltSoft: '#EBF0FF',
  cobaltBorder: '#D6E0FF',
  navy: '#10205A',

  // Emerald (Success, Verified, Escrowed Paid)
  emerald: '#0B7A4B',
  emeraldBright: '#0B8A4E',
  emeraldSoft: '#E6F5EC',
  emeraldSoftAlt: '#E6F6EE',
  emeraldBorder: '#A6E2C4',

  // Warm Amber (Stars, Pending, Warning)
  amber: '#FFB547',
  amberDark: '#7A4D00',
  amberText: '#8A5A00',
  amberTextDeep: '#7A4D00',
  amberIcon: '#C27803',
  amberInk: '#7A4D00',
  amberSoft: '#FFF4DC',
  amberBorder: '#F5DFA8',

  // Crimson (SOS, Danger, Rejections)
  crimson: '#B42318',
  crimsonDeep: '#961B12',
  crimsonSoft: '#FDECEA',
  crimsonBorder: '#F5C2C0',

  // Dark Reels Surface
  reelsBg: '#050914',
} as const;

export const DREVO_RADII = {
  headerWave: 28,
  authWave: 32,
  card: 20,
  cardLg: 24,
  sheetTop: 28,
  sheet: 24,
  button: 14,
  control: 14,
  pillSegmentWrap: 16,
  pillSegment: 12,
  input: 14,
  badge: 8,
  full: 9999,
} as const;

export const DREVO_SHADOWS: Record<'card' | 'cardSubtle' | 'button' | 'fab' | 'soft', ViewStyle> = {
  card: Platform.select({
    ios: {
      shadowColor: '#0A1230',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.06,
      shadowRadius: 18,
    },
    android: { elevation: 4 },
    default: {},
  }) as ViewStyle,
  cardSubtle: Platform.select({
    ios: {
      shadowColor: '#0A1230',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.04,
      shadowRadius: 12,
    },
    android: { elevation: 2 },
    default: {},
  }) as ViewStyle,
  soft: Platform.select({
    ios: {
      shadowColor: '#0A1230',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
    },
    android: { elevation: 1 },
    default: {},
  }) as ViewStyle,
  button: Platform.select({
    ios: {
      shadowColor: '#0044FC',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius: 14,
    },
    android: { elevation: 5 },
    default: {},
  }) as ViewStyle,
  fab: Platform.select({
    ios: {
      shadowColor: '#B42318',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.34,
      shadowRadius: 16,
    },
    android: { elevation: 7 },
    default: {},
  }) as ViewStyle,
};

export const DREVO_TYPE = {
  h1: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 } as TextStyle,
  h2: { fontSize: 18, lineHeight: 24, fontWeight: '800', letterSpacing: -0.25 } as TextStyle,
  h3: { fontSize: 16, lineHeight: 22, fontWeight: '800' } as TextStyle,
  body: { fontSize: 15, lineHeight: 22, fontWeight: '500' } as TextStyle,
  sub: { fontSize: 14, lineHeight: 20, fontWeight: '600' } as TextStyle,
  caption: { fontSize: 12, lineHeight: 17, fontWeight: '500' } as TextStyle,
  micro: { fontSize: 11, lineHeight: 15, fontWeight: '700' } as TextStyle,
  tabLabel: { fontSize: 12, lineHeight: 16, fontWeight: '700' } as TextStyle,
  mono: Platform.select({
    ios: { fontFamily: 'Menlo' },
    android: { fontFamily: 'monospace' },
    default: {},
  }) as TextStyle,
  tabular: Platform.select({
    ios: { fontFamily: 'Menlo' },
    android: { fontFamily: 'monospace' },
    default: {},
  }) as TextStyle,
};

/**
 * Dynamic in-app RTL helpers matching web `dir={isRtl ? 'rtl' : 'ltr'}` instantaneously
 * without requiring app reload via I18nManager.forceRTL().
 */
export function rtlRow(isRtl: boolean): ViewStyle {
  return { flexDirection: isRtl ? 'row-reverse' : 'row' };
}

export function rtlText(isRtl: boolean): TextStyle {
  return {
    textAlign: isRtl ? 'right' : 'left',
    writingDirection: isRtl ? 'rtl' : 'ltr',
  };
}

export function rtlAlign(isRtl: boolean): 'flex-end' | 'flex-start' {
  return isRtl ? 'flex-end' : 'flex-start';
}

export function rtlFlip(isRtl: boolean): ViewStyle {
  return isRtl ? { transform: [{ scaleX: -1 }] } : {};
}

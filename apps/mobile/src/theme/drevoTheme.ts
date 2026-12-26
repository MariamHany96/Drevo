import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import { colors, radius } from '../core/utils/designTokens';

export const DREVO_COLORS = colors;

export const DREVO_RADII = radius;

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

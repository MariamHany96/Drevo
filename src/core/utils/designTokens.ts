/**
 * The design values both apps share. Every value is one the apps already used: nothing was rounded or merged.
 * The web copy for Tailwind is in src/index.css, and a test keeps the two equal.
 */
export const colors = {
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

  // Kept apart from their near twins until the design is unified
  onCobalt: '#DCE4FF',
  amberVivid: '#FFB020',
  crimsonBorderWarm: '#F5C2BE',
  crimsonBorderLight: '#F8C9C4',
  crimsonHover: '#FFF5F5',
  surfaceHover: '#FAFBFD',
  inkHover: '#141E46',
  blue: '#1D4ED8',
  amberDeep: '#B26A00',
  emeraldBorderLight: '#B6E4CC',
  crimsonHoverDark: '#911C13',
  inkHoverLight: '#19234D',
  canvasHover: '#EBEEF5',
  mint: '#6EE7B7',
  mintSoft: '#ECFDF5',
  mintBorder: '#A4F4CF',
  mintIcon: '#009966',
  mintInk: '#006045',

  // Something that was chosen
  selected: '#DBEAFE',
  unselected: '#F8FAFC',
  unread: '#F8FAFF',
  unselectedBorder: '#D8DEEA',
} as const;

export const radius = {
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
  inner: 10,
  medium: 12,
  tile: 16,
  capsule: 22,
  full: 9999,
} as const;

/** Font sizes in use. Rarer sizes are added when the screens that use them move over. */
export const fontSize = { micro: 10, caption: 11, body: 12, label: 13, bodyLarge: 14, bodyXLarge: 15, subtitle: 16, titleSmall: 17, titleMedium: 18, title: 20, titleLarge: 22, code: 24, heading: 28, display: 32 } as const;
export const fontWeight = { regular: '400', medium: '500', semibold: '600', bold: '700', extrabold: '800', black: '900' } as const;
export const spacing = { xxs: 4, xs: 6, sm: 8, md: 10, lg: 12, xl: 14, xxl: 16, xxxl: 20, huge: 24 } as const;

export type ColorName = keyof typeof colors;
export type FontSizeName = keyof typeof fontSize;
export type FontWeightName = keyof typeof fontWeight;
export type RadiusName = keyof typeof radius;

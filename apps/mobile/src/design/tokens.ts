export const colors = {
  canvas: '#F5F3EB',
  surface: '#FFFEFA',
  ink: '#24312B',
  muted: '#647269',
  line: '#E3E1D8',
  primary: '#4B66EA',
  primaryDark: '#344FC2',
  primaryTint: '#EDF0FF',
  hero: '#293E86',
  heroSoft: '#4059A1',
  positive: '#237451',
  positiveTint: '#E8F3EC',
  caution: '#946118',
  cautionTint: '#F8F0DF',
  absent: '#B84F46',
  absentTint: '#F8EAE6',
  pending: '#A8ADA6',
  white: '#FFFFFF',
  shadow: '#273A2E',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  section: 30,
} as const;

export const typeScale = {
  pageTitle: { fontSize: 29, lineHeight: 36, fontWeight: '800' as const, letterSpacing: -0.8 },
  sectionTitle: { fontSize: 19, lineHeight: 25, fontWeight: '800' as const, letterSpacing: -0.35 },
  cardTitle: { fontSize: 15, lineHeight: 21, fontWeight: '700' as const },
  body: { fontSize: 13, lineHeight: 20, fontWeight: '400' as const },
  supporting: { fontSize: 12, lineHeight: 18, fontWeight: '400' as const },
  caption: { fontSize: 10, lineHeight: 14, fontWeight: '600' as const },
} as const;

export const radii = {
  sm: 12,
  md: 18,
  lg: 24,
  pill: 999,
} as const;

export const motion = {
  fast: 180,
  standard: 280,
  relaxed: 360,
  stagger: 55,
} as const;

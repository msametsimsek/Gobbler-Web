export const C = {
  bg: '#F3F4F4',
  surface: '#FFFFFF',
  ink: '#1D1D1D',
  muted: '#525A61',
  soft: '#61676D',
  line: '#DBDEDF',
  nav: '#1D1D1D',
  accent: '#99611B',
  accentBg: '#FCF0DC',
  green: '#226B55',
  greenBg: '#E5F2EB',
  red: '#AC3935',
  redBg: '#FBEAE8',
  blue: '#3B607B',
  blueBg: '#E8EFF5',
  neutralBg: '#EEF1F4',
  brand: '#CE1F25',
  brandBg: '#FBE8E9',
  brandOnDark: '#FFA0A3',
  darkSurface: '#2B3034',
  onDarkMuted: '#D1D5D8',
} as const;
export const R = { field: 11, card: 14, small: 9, pill: 99 } as const;
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export type Tone = 'neutral' | 'green' | 'red' | 'amber' | 'blue';
export const tones: Record<Tone, { fg: string; bg: string }> = {
  neutral: { fg: C.muted, bg: C.neutralBg },
  green: { fg: C.green, bg: C.greenBg },
  red: { fg: C.red, bg: C.redBg },
  amber: { fg: '#99611B', bg: C.accentBg },
  blue: { fg: C.blue, bg: C.blueBg },
};
export const toneFor = (status: string): Tone =>
  ['Aktif', 'Onaylandı', 'Tamamlandı', 'Kapalı', 'Çevrimiçi'].includes(status)
    ? 'green'
    : ['Serviste', 'İşlemde', 'İnceleniyor', 'Atandı'].includes(status)
      ? 'amber'
      : ['Kritik', 'Reddedildi'].includes(status)
        ? 'red'
        : 'neutral';

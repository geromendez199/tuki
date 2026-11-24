// Tokens centralizados: cambiá estos valores para ajustar la identidad.
export const MARCA = 'Tuki';

export const color = {
  // Colores del logo: azul marino #002D69 y amarillo #FFE374.
  brand: '#002D69',
  brandSoft: '#E6EDF7',
  bg: '#F8FAF7',
  ink: '#0B1B33',
  muted: '#55675F',
  line: '#D9E3DD',
  card: '#FFFFFF',
  accent: '#FFE374',
  accentInk: '#002D69',
  ok: '#1B6B50',
  okBg: '#E2F2EB',
  warn: '#7A4300',
  warnBg: '#FFF0DF',
  danger: '#9E2A1F',
  dangerBg: '#FBE7E4',
  neutral: '#E9EEEB',
  focus: '#0B5CAD',
  overlay: 'rgba(23,40,35,0.45)',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;
export const TOQUE_MIN = 48;

export const font = {
  titulo: { fontSize: 26, lineHeight: 32, fontWeight: '800' as const, color: color.ink },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '800' as const, color: color.ink },
  h3: { fontSize: 17, lineHeight: 22, fontWeight: '700' as const, color: color.ink },
  texto: { fontSize: 16, lineHeight: 22, fontWeight: '400' as const, color: color.ink },
  chico: { fontSize: 14, lineHeight: 20, fontWeight: '500' as const, color: color.muted },
  micro: { fontSize: 12, lineHeight: 16, fontWeight: '700' as const, color: color.muted },
};

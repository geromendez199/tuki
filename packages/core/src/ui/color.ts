// Color en OKLCH y contraste (WCAG 2 y APCA). Sin dependencias: lo usan el generador de tokens.css y las pruebas de contraste.

export interface Rgb { r: number; g: number; b: number; a: number }
export interface Oklch { l: number; c: number; h: number; a: number }

/** "#RRGGBB" o "rgba(r, g, b, a)" → canales 0..1. */
export function leerColor(texto: string): Rgb {
  const t = texto.trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(t);
  if (hex) {
    const n = parseInt(hex[1]!, 16);
    return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: 1 };
  }
  const rgba = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(t);
  if (rgba) return { r: +rgba[1]! / 255, g: +rgba[2]! / 255, b: +rgba[3]! / 255, a: rgba[4] === undefined ? 1 : +rgba[4] };
  throw new Error(`color no reconocido: ${texto}`);
}

const lineal = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

export function aOklch(texto: string): Oklch {
  const { r, g, b, a } = leerColor(texto);
  const [R, G, B] = [lineal(r), lineal(g), lineal(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(A * A + Bb * Bb);
  let H = (Math.atan2(Bb, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C, h: C < 0.0005 ? 0 : H, a };
}

const num = (n: number, d: number) => {
  const v = Number(n.toFixed(d));
  return Object.is(v, -0) ? '0' : String(v);
};

/** Texto CSS `oklch(L C H)` o `oklch(L C H / a)`, con 3 decimales en L y C. */
export function cssOklch(texto: string): string {
  const { l, c, h, a } = aOklch(texto);
  const base = `${num(l, 3)} ${num(c, 3)} ${num(h, 3)}`;
  return a < 1 ? `oklch(${base} / ${num(a, 2)})` : `oklch(${base})`;
}

/** Mezcla un color con transparencia sobre su fondo opaco. */
export function sobre(frente: string, fondo: string): Rgb {
  const f = leerColor(frente);
  const b = leerColor(fondo);
  return { r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 };
}

const rgbDe = (c: string | Rgb): Rgb => (typeof c === 'string' ? leerColor(c) : c);

/** Contraste WCAG 2 (1..21). */
export function contrasteWcag(frente: string | Rgb, fondo: string | Rgb): number {
  const lum = ({ r, g, b }: Rgb) => 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b);
  const [a, b] = [lum(rgbDe(frente)), lum(rgbDe(fondo))];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** APCA Lc (0.0.98G-4g). Positivo: texto claro sobre fondo oscuro; negativo: oscuro sobre claro. */
export function contrasteApca(frente: string | Rgb, fondo: string | Rgb): number {
  const y = ({ r, g, b }: Rgb) => 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
  const ajustar = (v: number) => (v > 0.022 ? v : v + (0.022 - v) ** 1.414);
  const txt = ajustar(y(rgbDe(frente)));
  const bg = ajustar(y(rgbDe(fondo)));
  if (Math.abs(bg - txt) < 0.0005) return 0;
  let s: number;
  if (bg > txt) {
    s = (bg ** 0.56 - txt ** 0.57) * 1.14;
    return s < 0.1 ? 0 : (s - 0.027) * 100;
  }
  s = (bg ** 0.65 - txt ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
}

const gamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** OKLCH → "#rrggbb" (recorta al gamut sRGB). */
export function deOklch({ l, c, h }: Pick<Oklch, 'l' | 'c' | 'h'>): string {
  const A = c * Math.cos((h * Math.PI) / 180);
  const B = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ].map((v) => Math.round(Math.min(1, Math.max(0, gamma(v))) * 255));
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

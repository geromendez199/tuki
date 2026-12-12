// Design tokens de Tuki. Fuente única para Android, iOS y web.
// Marca: azul marino #002D69 y amarillo #FFE374 del logo. Base cálida de papel; el amarillo es acento, no fondo.
// Los valores van en hex (sRGB) porque también los usan Android e iOS; tokens.css anota el equivalente OKLCH de cada uno.
// Para ajustar contraste se mueve solo la L de OKLCH (ver ui/color.ts) y lo verifica ui/contraste.test.ts.

export const paleta = {
  marino: '#002D69',
  marinoClaro: '#E8EEF8',
  amarillo: '#FFE374',
  amarilloSuave: '#FFF1B8',
  papel: '#FBF8F1',
  papelHundido: '#F3EEE2',
  blanco: '#FFFFFF',
  tinta: '#101B30',
  tinta2: '#4A5468',
  tinta3: '#636C84', // L 0.533 en OKLCH: 4.5:1 también sobre papelHundido
  linea: '#E5DECF',
  lineaFuerte: '#CBC2AE',
  verde: '#1D7046',
  verdeSuave: '#E3F1E8',
  ambar: '#875400',
  ambarSuave: '#FFF3D1',
  rojo: '#B3261E',
  rojoSuave: '#FCE8E6',
  noche: '#0B1424',
  noche2: '#121D33',
  noche3: '#1B2843',
  nocheLinea: '#2C3A58',
  claro: '#F2EEE4',
  claro2: '#BAC1D0',
  claro3: '#ABB5C8', // L 0.771: APCA ≥ 60 sobre los tres fondos oscuros
} as const;

export interface Colores {
  fondo: string;
  superficie: string;
  superficieHundida: string;
  texto: string;
  texto2: string;
  texto3: string;
  linea: string;
  lineaFuerte: string;
  controlBorde: string; // borde de campos y botones secundarios: ≥ 3:1 sobre el fondo (WCAG 1.4.11)
  marca: string; // texto de marca, enlaces y acción principal
  sobreMarca: string;
  bloque: string; // fondo de secciones de marca (cabeceras de nivel A y B, cuenta regresiva). En oscuro no pasa a amarillo.
  sobreBloque: string;
  sobreBloque2: string; // texto secundario sobre el bloque (subtítulos, dirección)
  bloqueAcento: string; // amarillo sobre el bloque: dígitos de la cuenta regresiva, detalles; nunca sobre papel
  sombraDura: string; // sombra plana desplazada (solo niveles A y B, ver DISENO.md)
  marcaSuave: string; // selección, fondos de énfasis leve
  sobreMarcaSuave: string;
  acento: string; // amarillo del logo
  sobreAcento: string;
  resaltado: string; // marcador detrás de cifras clave
  ok: string;
  okSuave: string;
  alerta: string;
  alertaSuave: string;
  error: string;
  errorSuave: string;
  foco: string;
  velo: string;
}

export const claro: Colores = {
  fondo: paleta.papel,
  superficie: paleta.blanco,
  superficieHundida: paleta.papelHundido,
  texto: paleta.tinta,
  texto2: paleta.tinta2,
  texto3: paleta.tinta3,
  linea: paleta.linea,
  lineaFuerte: paleta.lineaFuerte,
  controlBorde: '#8C846F',
  marca: paleta.marino,
  sobreMarca: paleta.blanco,
  bloque: paleta.marino,
  sobreBloque: paleta.blanco,
  sobreBloque2: paleta.marinoClaro,
  bloqueAcento: paleta.amarillo,
  sombraDura: paleta.noche,
  marcaSuave: paleta.marinoClaro,
  sobreMarcaSuave: paleta.marino,
  acento: paleta.amarillo,
  sobreAcento: paleta.marino,
  resaltado: paleta.amarilloSuave,
  ok: paleta.verde,
  okSuave: paleta.verdeSuave,
  alerta: paleta.ambar,
  alertaSuave: paleta.ambarSuave,
  error: paleta.rojo,
  errorSuave: paleta.rojoSuave,
  foco: '#1A5FD0',
  velo: 'rgba(16, 27, 48, 0.45)',
};

export const oscuro: Colores = {
  fondo: paleta.noche,
  superficie: paleta.noche2,
  superficieHundida: '#0F1A2D',
  texto: paleta.claro,
  texto2: paleta.claro2,
  texto3: paleta.claro3,
  linea: paleta.nocheLinea,
  lineaFuerte: '#3D4C6E',
  controlBorde: '#7D89A3',
  marca: paleta.claro,
  sobreMarca: paleta.noche,
  bloque: '#16244A', // marino de noche: se distingue del fondo y nunca se vuelve amarillo
  sobreBloque: paleta.claro,
  sobreBloque2: paleta.claro2,
  bloqueAcento: paleta.amarillo,
  sombraDura: '#000000',
  marcaSuave: paleta.noche3,
  sobreMarcaSuave: paleta.amarillo,
  acento: paleta.amarillo,
  sobreAcento: paleta.marino,
  resaltado: 'rgba(255, 227, 116, 0.22)',
  ok: '#7BD3A1',
  okSuave: '#12301F',
  alerta: '#F2C14E',
  alertaSuave: '#33270B',
  error: '#FF9A90', // L 0.793: APCA ≥ 60 también sobre errorSuave
  errorSuave: '#3A1714',
  foco: '#8AB4FF',
  velo: 'rgba(0, 0, 0, 0.6)',
};

// Grilla de 4 px.
export const espacio = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 } as const;
export const radio = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
export const TOQUE_MIN = 48;
export const ANCHO_LECTURA = 640; // contenedor máximo en tablets y escritorio
export const ANCHO_ESCRITORIO = 960; // desde 1280 px de ventana: más aire para listas y fichas
export const PUNTO_ESCRITORIO = 1280;

export const FAMILIA = 'Figtree';

// Escala tipográfica: 5 tamaños, 3 pesos. En una pantalla se usan hasta 4.
export const tipografia = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '800' as const, letterSpacing: -0.4 },
  titulo: { fontSize: 22, lineHeight: 28, fontWeight: '800' as const, letterSpacing: -0.2 },
  cuerpo: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  enfasis: { fontSize: 16, lineHeight: 24, fontWeight: '600' as const },
  etiqueta: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const },
  nota: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  micro: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.2 },
};

export type VarianteTexto = keyof typeof tipografia;

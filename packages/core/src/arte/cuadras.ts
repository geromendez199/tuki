// "Cuadras": generador determinista de portadas para locales sin foto.
// Un damero de manzanas con bulevares cada pocas cuadras, una plaza y parcelas que se subdividen;
// unas pocas vidrieras se encienden en amarillo y una de ellas, la del propio local, brilla más.
// Misma semilla, mismo dibujo, en Android, iOS, web y en el visor p5.js (docs/arte/cuadras.html).

export interface PaletaCuadras {
  fondo: string; // calles
  manzanas: string[]; // tonos de parcelas, de oscuro a claro
  luz: string; // vidrieras
  luzFuerte: string; // el local
  arboles: string; // bulevar y plaza
}

export const PALETA_TUKI: PaletaCuadras = {
  fondo: '#00214D',
  manzanas: ['#002D69', '#0A3A7A', '#13478C', '#1E5499'],
  luz: '#FFE374',
  luzFuerte: '#FFF1B8',
  arboles: '#2F6B5A',
};

export interface ParametrosCuadras {
  semilla: number;
  ancho: number;
  alto: number;
  manzana: number; // lado de una manzana en px
  calle: number; // ancho de calle en px
  cadaBulevar: number; // cada cuántas calles hay un bulevar
  luces: number; // probabilidad base de vidriera encendida (0–1)
  giro: number; // giro del damero en grados
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  r?: number;
}

export interface Punto {
  x: number;
  y: number;
  r: number;
  color: string;
}

export interface Dibujo {
  ancho: number;
  alto: number;
  fondo: string;
  giro: number;
  centro: { x: number; y: number };
  rects: Rect[];
  puntos: Punto[];
}

// ---------------------------------------------------------------- azar con semilla
export function semillaDeTexto(texto: string): number {
  let h = 0x811c9dc5; // FNV-1a 32 bits
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) || 1;
}

export function mulberry32(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ruido de valor 2D suave: carácter de barrio que cambia de a poco entre manzanas vecinas.
function ruido2D(semilla: number) {
  const h = (x: number, y: number) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(semilla, 982451653);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const suave = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = suave(x - x0);
    const fy = suave(y - y0);
    const a = h(x0, y0) + (h(x0 + 1, y0) - h(x0, y0)) * fx;
    const b = h(x0, y0 + 1) + (h(x0 + 1, y0 + 1) - h(x0, y0 + 1)) * fx;
    return a + (b - a) * fy;
  };
}

export function parametrosPara(id: string, ancho: number, alto: number): ParametrosCuadras {
  const semilla = semillaDeTexto(id);
  const azar = mulberry32(semilla);
  const escala = Math.max(0.6, Math.min(2.2, Math.sqrt((ancho * alto) / (390 * 160))));
  return {
    semilla,
    ancho,
    alto,
    manzana: Math.round((34 + azar() * 14) * escala),
    calle: Math.max(3, Math.round((5 + azar() * 2) * escala)),
    cadaBulevar: 3 + Math.floor(azar() * 3),
    luces: 0.045 + azar() * 0.035,
    giro: (azar() - 0.5) * 10,
  };
}

// ---------------------------------------------------------------- algoritmo
export function generarCuadras(p: ParametrosCuadras, paleta: PaletaCuadras = PALETA_TUKI): Dibujo {
  const azar = mulberry32(p.semilla);
  const barrio = ruido2D(p.semilla);
  const rects: Rect[] = [];
  const puntos: Punto[] = [];

  // Se cubre un área mayor que el lienzo para que el giro no deje esquinas vacías.
  // Margen justo para el giro (unos pocos grados): sin esquinas vacías y sin dibujar de más.
  const seno = Math.abs(Math.sin((p.giro * Math.PI) / 180));
  const margen = seno * Math.max(p.ancho, p.alto) * 0.6 + p.manzana + p.calle * 3;
  const x0 = -margen;
  const y0 = -margen;
  const x1 = p.ancho + margen;
  const y1 = p.alto + margen;

  // Calles: cada `cadaBulevar` una es bulevar, el doble de ancha y con cantero de árboles.
  const cortes = (inicio: number, fin: number, desfase: number) => {
    const xs: { pos: number; ancho: number; bulevar: boolean }[] = [];
    let pos = inicio;
    let i = desfase;
    while (pos < fin) {
      const bulevar = i % p.cadaBulevar === 0;
      const ancho = bulevar ? p.calle * 2.4 : p.calle;
      xs.push({ pos, ancho, bulevar });
      pos += ancho + p.manzana;
      i++;
    }
    return xs;
  };
  const columnas = cortes(x0, x1, Math.floor(azar() * p.cadaBulevar));
  const filas = cortes(y0, y1, Math.floor(azar() * p.cadaBulevar));

  // Plaza: la manzana más cercana al centro óptico (un poco a la izquierda, deja aire al local).
  const objetivo = { x: p.ancho * 0.36, y: p.alto * 0.5 };
  let plaza = { c: 0, f: 0, d: Infinity };
  // El local: una parcela encendida cerca del tercio derecho.
  const objetivoLocal = { x: p.ancho * 0.7, y: p.alto * 0.48 };

  const manzanas: { x: number; y: number; c: number; f: number }[] = [];
  for (let f = 0; f < filas.length; f++) {
    for (let c = 0; c < columnas.length; c++) {
      const x = columnas[c].pos + columnas[c].ancho;
      const y = filas[f].pos + filas[f].ancho;
      manzanas.push({ x, y, c, f });
      const d = Math.hypot(x + p.manzana / 2 - objetivo.x, y + p.manzana / 2 - objetivo.y);
      if (d < plaza.d) plaza = { c, f, d };
    }
  }

  // Canteros de bulevar: hileras de árboles a lo largo del eje.
  const paso = Math.max(10, p.calle * 2.8);
  for (const col of columnas.filter((k) => k.bulevar)) {
    const cx = col.pos + col.ancho / 2;
    for (let y = y0; y < y1; y += paso) puntos.push({ x: cx, y, r: p.calle * 0.32, color: paleta.arboles });
  }
  for (const fil of filas.filter((k) => k.bulevar)) {
    const cy = fil.pos + fil.ancho / 2;
    for (let x = x0; x < x1; x += paso) puntos.push({ x, y: cy, r: p.calle * 0.32, color: paleta.arboles });
  }

  let local: Rect | null = null;
  let mejorLocal = Infinity;

  for (const m of manzanas) {
    if (m.c === plaza.c && m.f === plaza.f) {
      // Plaza: verde con senderos en cruz y diagonales; una fuente al centro.
      rects.push({ x: m.x, y: m.y, w: p.manzana, h: p.manzana, color: paleta.arboles, r: 2 });
      const cx = m.x + p.manzana / 2;
      const cy = m.y + p.manzana / 2;
      const s = Math.max(1.5, p.calle * 0.35);
      rects.push({ x: cx - s / 2, y: m.y, w: s, h: p.manzana, color: paleta.manzanas[0] });
      rects.push({ x: m.x, y: cy - s / 2, w: p.manzana, h: s, color: paleta.manzanas[0] });
      puntos.push({ x: cx, y: cy, r: p.manzana * 0.14, color: paleta.manzanas[1] });
      continue;
    }

    // Carácter del barrio: densidad de subdivisión y tono según el ruido.
    const caracter = barrio(m.c * 0.55, m.f * 0.55);
    const partes = 2 + Math.floor(caracter * 2 + azar() * 0.9); // 2 a 4 parcelas por manzana
    const horizontal = azar() < 0.5;
    const gap = Math.max(1, p.calle * 0.22);
    // Cortes repartidos parejo con un desvío acotado: lotes de frentes distintos, nunca una astilla.
    const cortesParcela: number[] = [0];
    for (let i = 1; i < partes; i++) {
      const base = i / partes;
      const desvio = (azar() - 0.5) * (0.55 / partes);
      const previo = cortesParcela[cortesParcela.length - 1];
      cortesParcela.push(Math.min(1 - 0.1, Math.max(previo + 0.1, base + desvio)));
    }
    cortesParcela.push(1);

    for (let i = 0; i < cortesParcela.length - 1; i++) {
      const a = cortesParcela[i];
      const b = cortesParcela[i + 1];
      const tono = paleta.manzanas[Math.min(paleta.manzanas.length - 1, Math.floor((caracter * 0.7 + azar() * 0.3) * paleta.manzanas.length))];
      const r: Rect = horizontal
        ? { x: m.x, y: m.y + a * p.manzana + (i ? gap / 2 : 0), w: p.manzana, h: (b - a) * p.manzana - (i ? gap / 2 : 0) - gap / 2, color: tono, r: 1 }
        : { x: m.x + a * p.manzana + (i ? gap / 2 : 0), y: m.y, w: (b - a) * p.manzana - (i ? gap / 2 : 0) - gap / 2, h: p.manzana, color: tono, r: 1 };
      if (r.w <= 1 || r.h <= 1) continue;
      rects.push(r);

      // Vidrieras: pocas, más probables donde el barrio es más denso (zonas comerciales).
      if (azar() < p.luces * (0.6 + caracter)) {
        const ancho = horizontal ? Math.min(r.w * 0.28, p.manzana * 0.22) : Math.max(2, r.w * 0.6);
        const alto = horizontal ? Math.max(2, r.h * 0.5) : Math.min(r.h * 0.28, p.manzana * 0.22);
        const borde = azar() < 0.5;
        rects.push({
          x: horizontal ? (borde ? r.x : r.x + r.w - ancho) : r.x + (r.w - ancho) / 2,
          y: horizontal ? r.y + (r.h - alto) / 2 : borde ? r.y : r.y + r.h - alto,
          w: ancho,
          h: alto,
          color: paleta.luz,
          r: 1,
        });
      }

      const d = Math.hypot(r.x + r.w / 2 - objetivoLocal.x, r.y + r.h / 2 - objetivoLocal.y);
      if (d < mejorLocal && r.w > p.manzana * 0.3 && r.h > p.manzana * 0.3) {
        mejorLocal = d;
        local = r;
      }
    }
  }

  // El local: su parcela entera encendida, con un halo de calle iluminada alrededor.
  if (local) {
    const l = local as Rect;
    const halo = Math.max(3, p.calle * 0.9);
    rects.push({ x: l.x - halo, y: l.y - halo, w: l.w + halo * 2, h: l.h + halo * 2, color: paleta.luz, r: 3 });
    rects.push({ x: l.x, y: l.y, w: l.w, h: l.h, color: paleta.luzFuerte, r: 2 });
  }

  return {
    ancho: p.ancho,
    alto: p.alto,
    fondo: paleta.fondo,
    giro: p.giro,
    centro: { x: p.ancho / 2, y: p.alto / 2 },
    rects,
    puntos,
  };
}

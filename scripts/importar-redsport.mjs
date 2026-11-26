// Importa el catálogo de Red Sport (API pública de VTEX) a menu_items del local loc-red-sport.
// Corre fuera de la base: baja las páginas acá y escribe en lotes chicos con pausas, para no cargar la base.
//
// Uso:
//   node scripts/importar-redsport.mjs --prueba            # baja y transforma, no escribe; muestra resumen
//   node scripts/importar-redsport.mjs                     # escribe en Supabase
//   node scripts/importar-redsport.mjs --archivo datos.json  # usa un JSON ya bajado (array de productos VTEX)
//
// Clave: SUPABASE_SECRET_KEY (clave de servicio). Nunca va en el repo. En el entorno de Claude Code la inyecta
// el proxy en el encabezado apikey, así que el script manda un valor de relleno si la variable no está.
import { readFileSync } from 'node:fs';

const PROYECTO = 'https://eikipkjfbwibdullbjrh.supabase.co';
const LOCAL = 'loc-red-sport';
const API = 'https://www.redsportonline.com.ar/api/catalog_system/pub/products/search';
const POR_PAGINA = 50;
const LOTE = 200;
const PAUSA_MS = 1500;
const args = process.argv.slice(2);
const prueba = args.includes('--prueba');
const archivo = args.includes('--archivo') ? args[args.indexOf('--archivo') + 1] : null;
const clave = process.env.SUPABASE_SECRET_KEY || 'sb_secret_relleno';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function traer(url, intentos = 4) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(60_000) });
      if (r.ok || r.status === 206) return await r.json();
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (i === intentos) throw new Error(`${url}: ${e.message}`);
      await esperar(1000 * i);
    }
  }
}

// Categorías hoja del árbol de Red Sport; cada producto aparece en la más específica.
async function categoriasHoja() {
  const arbol = await traer('https://www.redsportonline.com.ar/api/catalog_system/pub/category/tree/2');
  const hojas = [];
  const recorrer = (nodos, ruta) => {
    for (const n of nodos) {
      const r = `${ruta}${n.id}/`;
      if (n.children?.length) recorrer(n.children, r);
      else hojas.push(r);
    }
  };
  recorrer(arbol, '/');
  return hojas;
}

async function bajarCatalogo() {
  const productos = new Map();
  const hojas = await categoriasHoja();
  for (const hoja of hojas) {
    for (let desde = 0; desde < 2550; desde += POR_PAGINA) {
      const pagina = await traer(`${API}?fq=C:${hoja}&_from=${desde}&_to=${desde + POR_PAGINA - 1}`);
      for (const p of pagina) productos.set(p.productId, p);
      if (pagina.length < POR_PAGINA) break;
      await esperar(300);
    }
    console.log(`categoría ${hoja}: ${productos.size} productos acumulados`);
  }
  return [...productos.values()];
}

const talleDe = (item) => {
  const t = item.Talle?.[0];
  return t ? String(t).trim().replace(/\.0$/, '') : null;
};

export function aFila(p) {
  const items = p.items ?? [];
  const oferta = (it) => it.sellers?.[0]?.commertialOffer ?? {};
  const precioDe = (it) => Math.round(Number(oferta(it).Price ?? 0) * 100);
  const stockDe = (it) => Number(oferta(it).AvailableQuantity ?? 0);
  const conStock = items.filter((it) => stockDe(it) > 0 && precioDe(it) > 0);
  const base = (conStock.length ? conStock : items).map(precioDe).filter((n) => n > 0);

  const talles = [];
  const precios = {};
  const stockPorTalle = {};
  for (const it of items) {
    const t = talleDe(it);
    if (!t) continue;
    if (!talles.includes(t)) talles.push(t);
    const pr = precioDe(it);
    if (pr > 0) precios[t] = precios[t] ? Math.min(precios[t], pr) : pr;
    stockPorTalle[t] = (stockPorTalle[t] ?? 0) + stockDe(it);
  }
  // Talle único ("UNI"): no hay nada que elegir, el producto va sin selector.
  if (talles.length === 1 && talles[0] === 'UNI') {
    talles.length = 0;
    for (const k of Object.keys(precios)) delete precios[k];
    for (const k of Object.keys(stockPorTalle)) delete stockPorTalle[k];
  }
  const categoria = (p.categories?.[0] ?? '').replace(/^\/|\/$/g, '').split('/').filter(Boolean).join(' › ').slice(0, 120) || null;
  const imagen = items[0]?.images?.[0]?.imageUrl ?? null;
  const marca = (p.brand ?? '').trim();
  return {
    id: `rs-${p.productId}`,
    local_id: LOCAL,
    nombre: String(p.productName ?? '').trim().slice(0, 200),
    descripcion: marca ? `Marca: ${marca}` : '',
    precio_centavos: base.length ? Math.min(...base) : 0,
    vegetariano: false,
    porciones: 1,
    disponible: conStock.length > 0,
    imagen_url: imagen && imagen.startsWith('https://') ? imagen : null,
    categoria,
    stock_unidades: items.reduce((a, it) => a + stockDe(it), 0),
    talles,
    precios_talle: precios,
    talles_agotados: talles.filter((t) => (stockPorTalle[t] ?? 0) <= 0),
  };
}

async function escribir(filas) {
  for (let i = 0; i < filas.length; i += LOTE) {
    const lote = filas.slice(i, i + LOTE);
    // Con IMPORT_TOKEN: función temporal importar_productos_lote (clave pública + token de un solo uso).
    // Sin token: escritura directa con la clave de servicio.
    const token = process.env.IMPORT_TOKEN;
    const r = token
      ? await fetch(`${PROYECTO}/rest/v1/rpc/importar_productos_lote`, {
          method: 'POST',
          headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY ?? '', 'content-type': 'application/json' },
          body: JSON.stringify({ p_token: token, p_filas: lote }),
          signal: AbortSignal.timeout(60_000),
        })
      : await fetch(`${PROYECTO}/rest/v1/menu_items?on_conflict=id`, {
          method: 'POST',
          headers: {
            apikey: clave,
            'content-type': 'application/json',
            prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(lote),
          signal: AbortSignal.timeout(60_000),
        });
    if (!r.ok) throw new Error(`lote ${i / LOTE + 1}: HTTP ${r.status} ${await r.text()}`);
    console.log(`escritos ${Math.min(i + LOTE, filas.length)}/${filas.length}`);
    await esperar(PAUSA_MS);
  }
}

if (process.argv[1]?.endsWith('importar-redsport.mjs')) {
  const crudos = archivo ? JSON.parse(readFileSync(archivo, 'utf8')) : await bajarCatalogo();
  const filas = crudos.map(aFila).filter((f) => f.nombre && f.precio_centavos > 0);
  const resumen = {
    productos: filas.length,
    descartados: crudos.length - filas.length,
    disponibles: filas.filter((f) => f.disponible).length,
    conTalles: filas.filter((f) => f.talles.length).length,
    conPrecioPorTalle: filas.filter((f) => new Set(Object.values(f.precios_talle)).size > 1).length,
    sinImagen: filas.filter((f) => !f.imagen_url).length,
    categorias: new Set(filas.map((f) => f.categoria)).size,
  };
  console.log(JSON.stringify(resumen));
  if (prueba) {
    console.log(JSON.stringify(filas[0], null, 1));
  } else {
    await escribir(filas);
    console.log('listo');
  }
}

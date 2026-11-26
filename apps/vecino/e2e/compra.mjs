// Recorrido de compra en iPhone (emulación de tamaño móvil en Chromium; no es Safari real).
// Backend simulado con page.route: no escribe en Supabase ni cobra nada.
// Uso: npm run build:web && BASE=http://localhost:8103 node e2e/compra.mjs
import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const BASE = process.env.BASE ?? 'http://localhost:8103';
const REF = 'eikipkjfbwibdullbjrh';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 7200;
const uid = '00000000-0000-4000-8000-000000000001';
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', exp })}.x`;
const user = { id: uid, aud: 'authenticated', role: 'authenticated', email: 'prueba@ejemplo.test', is_anonymous: false, app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const sesion = { access_token: jwt, refresh_token: 'r', expires_in: 7200, expires_at: exp, token_type: 'bearer', user };

const local = { id: 'loc-prueba', nombre: 'Local de prueba', rubro: 'Veterinarias', barrio: 'Centro', referencia: 'Calle de prueba 1', ficticio: true, envio_propio: true,
  horario: [{ dias: [0, 1, 2, 3, 4, 5, 6], desde: '00:00', hasta: '24:00' }], barrios_envio: ['Microcentro', 'Alberdi'], envio_centavos: 200000,
  demora_min_min: 30, demora_max_min: 40, punto_retiro: 'Local de prueba', lat: null, lng: null, logo_url: null, contactos: [], servicios: [], fuente: 'prueba', verificado_el: '2026-11-25', pausado_hasta: null,
  menu_items: [{ id: 'p1', nombre: 'Producto de prueba', descripcion: null, precio_centavos: 1260000, vegetariano: false, porciones: 1, disponible: true, imagen_url: null, categoria: 'General' }] };

const resultados = [];
const ok = (nombre, cond, detalle = '') => resultados.push({ nombre, ok: !!cond, detalle });
const b = await chromium.launch();
const ctx = await b.newContext(devices['iPhone 13']);
await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('tuki.modo', 'cliente'); }, [`sb-${REF}-auth-token`, JSON.stringify(sesion)]);
const creaciones = [];
let fallarConfirmacion = false;
await ctx.route('**/*.supabase.co/**', async (r) => {
  const u = new URL(r.request().url()); const h = { 'access-control-allow-origin': '*' };
  const json = (o) => r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(o) });
  if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...h, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
  if (u.pathname.startsWith('/auth/v1/user')) return json(user);
  const m = u.pathname.match(/\/rest\/v1\/rpc\/(\w+)/);
  if (m) {
    if (m[1] === 'crear_pedido') {
      creaciones.push(JSON.parse(r.request().postData() ?? '{}').p_intento_id);
      if (fallarConfirmacion) return r.abort('internetdisconnected');
      return json({ id: 'PED-PRUEBA-1' });
    }
    if (m[1] === 'config_pedido') return json({ envio_domicilio: local.envio_propio, efectivo: true, cupones: false, barrio_disponible: true, lluvia_multiplicador: 1, servicio: null });
    if (m[1] === 'mis_roles') return json({ operador: false, locales: [] });
    // Catálogo bajo demanda: la lista de locales va sin carta; la carta y los productos se piden aparte.
    const conLocal = (it) => ({ ...it, local_id: local.id });
    if (m[1] === 'catalogo_locales') { const { menu_items, ...resto } = local; return json([{ ...resto, productos_total: menu_items.length, foto_destacada: null, servicios: [] }]); }
    if (m[1] === 'menu_de_local') { const items = local.menu_items.map(conLocal); return json({ total: items.length, items }); }
    if (m[1] === 'categorias_de_local') return json([{ categoria: 'General', total: local.menu_items.length, vegetarianos: 0 }]);
    if (m[1] === 'productos_por_id') { const ids = JSON.parse(r.request().postData() ?? '{}').p_ids ?? []; return json(local.menu_items.filter((it) => ids.includes(it.id)).map(conLocal)); }
    if (m[1] === 'buscar_productos') { const q = (JSON.parse(r.request().postData() ?? '{}').p_texto ?? '').toLowerCase(); return json(local.menu_items.filter((it) => it.nombre.toLowerCase().includes(q)).map(conLocal)); }
    return json([]);
  }
  if (u.pathname.endsWith('/rest/v1/pedidos')) {
    const fila = { id: 'PED-PRUEBA-1', local_id: local.id, locales: { nombre: local.nombre }, creado_en: new Date().toISOString(), actualizado_en: new Date().toISOString(), entrega: 'envio', barrio: 'Microcentro', punto_retiro: 'Local', direccion: 'Calle de prueba 123', direccion_referencia: null,
      pedido_lineas: [{ item_id: 'p1', nombre: 'Producto de prueba', cantidad: 1, precio_centavos: 1260000, subtotal_centavos: 1260000 }], comida_centavos: 1260000, envio_centavos: 200000, propina_centavos: 0, descuento_centavos: 0, service_fee: 0, surge_multiplier: 1, total_centavos: 1460000, demora_min_min: 30, demora_max_min: 40, ventana_desde: '00:00:00', ventana_hasta: '23:59:00', pago_id: 'PAG-PRUEBA', pago_estado: 'pendiente', estado: 'confirmado', pedido_eventos: [] };
    return json((r.request().headers().accept ?? '').includes('vnd.pgrst.object') ? fila : [fila]);
  }
  return json([]);
});
const p = await ctx.newPage(); const errores = [];
p.on('pageerror', (e) => errores.push(String(e)));
const sinDesborde = () => p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

await p.goto(BASE + '/', { waitUntil: 'load' });
const mascotas = p.getByRole('button', { name: 'Mascotas, 1 local' });
await mascotas.click();
ok('rubros: Mascotas muestra la veterinaria del catálogo', await p.getByRole('button', { name: /^Local de prueba\. Veterinarias/ }).count() === 1);
await p.getByRole('button', { name: 'Farmacias, Sin locales' }).click();
ok('rubros: Farmacias muestra su estado vacío', await p.getByText('Todavía no hay locales de farmacias', { exact: true }).count() === 1);
await p.getByRole('button', { name: 'Ver todos los rubros' }).click();
ok('rubros: se puede desplegar la taxonomía completa', await p.getByRole('button', { name: 'Hogar, Construcción y Decoración' }).count() === 1);
await p.getByRole('button', { name: 'Quitar filtro de rubro' }).click();
await p.getByTestId('buscar').fill('Producto de prueba');
await p.getByText('Producto de prueba', { exact: true }).click();
await p.waitForURL('**/plato/p1');
ok('búsqueda: el producto abre su ficha', new URL(p.url()).pathname === '/plato/p1');
await p.getByRole('button', { name: /agregar|sumar|\+/i }).first().click();
await p.goto(BASE + '/carrito', { waitUntil: 'load' });
await p.getByText('Producto de prueba').waitFor();
ok('carrito: aparece el producto agregado', await p.getByText('Producto de prueba').count() > 0);
await p.reload();
await p.getByText('Producto de prueba').waitFor();
ok('carrito: el producto sigue después de recargar', await p.getByText('Producto de prueba').count() > 0);
await p.goto(BASE + '/local/loc-prueba');
await p.getByText('Producto de prueba').first().waitFor();
ok('iPhone: el local muestra su producto sin desborde', await sinDesborde());
await p.goBack();
await p.getByText('Producto de prueba').waitFor();
ok('carrito: el producto sigue al volver atrás', await p.getByText('Producto de prueba').count() > 0);
local.menu_items[0].disponible = false;
await p.reload();
await p.getByText('Hay un producto que se agotó. Sacalo para poder confirmar.').waitFor();
ok('carrito: un producto agotado bloquea la confirmación', await p.getByTestId('confirmar-pedido').isDisabled());
local.menu_items[0].disponible = true;
await p.reload();
const envioPropio = p.getByRole('radio', { name: 'Envío del comercio' });
await envioPropio.click();
local.envio_propio = false;
await p.reload();
await p.getByText('Retirás en el local').waitFor();
ok('retiro: una autorización revocada oculta el envío y conserva el carrito', await envioPropio.count() === 0 && await p.getByText('Producto de prueba').count() > 0);
local.envio_propio = true;
await p.reload();
await envioPropio.click();
await p.getByTestId('falta-envio').waitFor();
ok('envío: aviso de barrio antes de elegirlo', await p.getByTestId('falta-envio').count() > 0);
await p.getByText('Microcentro', { exact: true }).first().click(); await p.waitForTimeout(300);
await p.getByLabel('Calle y altura').fill('Calle de prueba 123'); await p.waitForTimeout(300);
ok('envío: aviso de barrio desaparece al elegirlo', await p.getByTestId('falta-envio').count() === 0);
fallarConfirmacion = true;
await p.getByTestId('confirmar-pedido').click();
await p.getByText(/Sin conexión. Revisá tu internet/).waitFor();
ok('conexión interrumpida: muestra el error y conserva el carrito', await p.getByText('Producto de prueba').count() > 0);
fallarConfirmacion = false;
await p.evaluate(() => { const el = document.querySelector('[data-testid=confirmar-pedido]'); el.click(); el.click(); });
await p.waitForTimeout(2500);
ok('doble toque: se envía un solo reintento', creaciones.length === 2, `intentos totales=${creaciones.length}`);
ok('reintento: conserva el identificador del pedido', creaciones.length === 2 && !!creaciones[0] && creaciones[0] === creaciones[1]);
ok('confirmación: llega a la pantalla del pedido', p.url().includes('/pedido/PED-PRUEBA-1'), p.url());
ok('iPhone: sin scroll horizontal al confirmar', await sinDesborde());
ok('sin errores de JavaScript', errores.length === 0, errores.slice(0, 2).join(' | '));

await b.close();
let fallos = 0;
for (const r of resultados) { console.log(`${r.ok ? 'OK  ' : 'FALLA'} ${r.nombre}${r.detalle ? ` (${r.detalle})` : ''}`); if (!r.ok) fallos++; }
console.log(`${resultados.length - fallos}/${resultados.length} pruebas OK`);
process.exit(fallos ? 1 : 0);

// Pruebas de humo por modo sobre el build web (dist servido localmente). No envía formularios: no crea datos.
// Uso: npm run build:web && BASE=http://localhost:8103 node e2e/modos.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const BASE = process.env.BASE ?? 'http://localhost:8103';
const resultados = [];
const ok = (nombre, cond, detalle = '') => resultados.push({ nombre, ok: !!cond, detalle });

const b = await chromium.launch();
const errores = [];
async function pagina(dispositivo, modo = 'cliente') {
  const ctx = await b.newContext(dispositivo);
  await ctx.addInitScript((m) => { try { localStorage.setItem('tuki.modo', m); } catch {} }, modo);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(String(e)));
  return p;
}
const ir = async (p, ruta) => { await p.goto(BASE + ruta, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000); };
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const iphone = devices['iPhone 13'];
const android = devices['Pixel 7'];

// Cliente (iPhone y Android)
for (const [nombre, disp] of [['iPhone', iphone], ['Android', android]]) {
  const p = await pagina(disp);
  await ir(p, '/');
  ok(`Cliente ${nombre}: inicio lista comercios`, await p.getByText('Comercios y servicios').count());
  await ir(p, '/local/loc-tu-forma');
  await p.getByRole('button', { name: /^Agregar / }).first().click();
  await p.waitForTimeout(500);
  ok(`Cliente ${nombre}: agregar muestra "Ver pedido"`, await p.getByRole('button', { name: /Ver pedido · 1 producto/ }).count());
  ok(`Cliente ${nombre}: ficha sin scroll horizontal`, (await overflow(p)) === 0);
}

// Primera visita web: catálogo y enlace directo respetado
{
  const ctx = await b.newContext(iphone); const p = await ctx.newPage();
  await ir(p, '/');
  ok('Primera visita: abre el catálogo', new URL(p.url()).pathname === '/' && await p.getByTestId('buscar').count());
  await ir(p, '/local/loc-el-yagua');
  ok('Enlace directo a un local no pasa por la bienvenida', new URL(p.url()).pathname === '/local/loc-el-yagua');
}

// Repartidor
{
  const p = await pagina(iphone, 'repartidor');
  await ir(p, '/repartidor');
  ok('Repartidor: inicio sin cuenta muestra cómo pedir el alta', await p.getByText('Todavía no sos repartidor').count());
  await ir(p, '/repartidor/cuenta');
  ok('Repartidor: solicitudes en pausa', await p.getByText(/Tuki no está incorporando repartidores/).count() && !(await p.getByLabel('Nombre y apellido').count()));
}

// Comercio
{
  const p = await pagina(iphone, 'comercio');
  await ir(p, '/comercio');
  ok('Comercio: inicio pide vincular el local', await p.getByRole('button', { name: 'Tengo un código' }).count());
  await ir(p, '/comercio/alta');
  ok('Comercio: alta con buscador de barrio', await p.getByLabel('Buscar barrio').count());
}

// Administración en iPhone y en PC
for (const [nombre, disp] of [['iPhone', iphone], ['PC', { viewport: { width: 1280, height: 800 } }]]) {
  const p = await pagina(disp);
  await ir(p, '/admin');
  ok(`Admin ${nombre}: pide el código de Atención`, await p.getByLabel('Código de Atención').count());
  ok(`Admin ${nombre}: sin scroll horizontal`, (await overflow(p)) === 0);
  // Cada módulo es una ruta propia: un enlace directo sin sesión de Atención cae en el mismo acceso, no en un 404.
  for (const ruta of ['pedidos', 'merchants', 'riders', 'live-ops', 'finance', 'settings']) {
    await ir(p, `/admin/${ruta}`);
    ok(`Admin ${nombre}: /admin/${ruta} pide el código`, await p.getByLabel('Código de Atención').count());
  }
}

await b.close();
ok('Sin errores de JavaScript en ninguna pantalla', errores.length === 0, errores.slice(0, 2).join(' | '));
for (const r of resultados) console.log(`${r.ok ? 'OK   ' : 'FALLA'} ${r.nombre}${r.detalle ? ' — ' + r.detalle : ''}`);
const fallas = resultados.filter((r) => !r.ok).length;
console.log(`\n${resultados.length - fallas}/${resultados.length} pruebas OK`);
process.exit(fallas ? 1 : 0);

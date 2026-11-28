// Ajustes del HTML exportado para Safari iOS y Chrome Android:
// idioma (lectores de pantalla), áreas seguras (viewport-fit=cover), color de la barra del navegador,
// descripción para buscadores y conexión anticipada con Supabase.
import { readFileSync, writeFileSync } from 'node:fs';

const ruta = process.argv[2] ?? 'dist/index.html';
let html = readFileSync(ruta, 'utf8');
html = html.replace(/<html lang="[^"]*"/, '<html lang="es-AR"');
html = html.replace(
  /<meta name="viewport" content="[^"]*"\s*\/?>/,
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />',
);
const extra = [
  '<style id="tuki-interaccion">@media (prefers-reduced-motion:no-preference){:is(a,button,[role="button"],[role="tab"]){transition:opacity 160ms ease,background-color 160ms ease,border-color 160ms ease}} :is(a,button,[role="button"],[role="tab"]):focus-visible{outline:2px solid #1A5FD0;outline-offset:-2px}@media (prefers-color-scheme:dark){:is(a,button,[role="button"],[role="tab"]):focus-visible{outline-color:#8AB4FF}}</style>',
  '<meta name="description" content="Encontrá comercios de Rafaela. Comprá comida, productos para mascotas y más, o reservá servicios en Tuki." />',
  '<link rel="preconnect" href="https://eikipkjfbwibdullbjrh.supabase.co" crossorigin />',
  // Servidores de fotos de los comercios: la conexión se abre mientras carga el JS (ahorra ~3 viajes en 4G).
  '<link rel="preconnect" href="https://redsport.vteximg.com.br" />',
  '<link rel="preconnect" href="https://acdn-us.mitiendanube.com" />',
  '<link rel="dns-prefetch" href="https://pedidosya.dhmedia.io" />',
  '<link rel="dns-prefetch" href="https://kcwkgewylivpmlxfdohg.supabase.co" />',
].filter((t) => !html.includes(t));
if (extra.length) html = html.replace('</head>', `${extra.join('\n')}\n</head>`);
if (!html.includes('name="theme-color"')) {
  html = html.replace('</head>', '<meta name="theme-color" content="#002D69" />\n</head>');
}
// Pantalla de carga sin JS: el celular muestra algo mientras baja y arranca la app (React la reemplaza al montar).
// Colores del tema (papel / noche) y bloques grises; respeta tema oscuro y movimiento reducido.
if (html.includes('<div id="root"></div>')) {
  const carga = `<style>
body{margin:0;background:#FBF8F1}@media (prefers-color-scheme:dark){body{background:#0B1424}}
#carga{flex:1;width:100%;box-sizing:border-box;min-height:100vh;background:#FBF8F1;font-family:system-ui,-apple-system,sans-serif;padding:16px}
#carga b{display:block;font-size:28px;font-weight:800;color:#002D69;letter-spacing:-.5px;padding:8px 0 20px}
#carga i{display:block;height:18px;border-radius:9px;background:#F3EEE2;margin:0 0 14px;animation:pulso 1.2s ease-in-out infinite}
#carga i:nth-child(odd){width:62%}#carga .t{height:120px;border-radius:12px;width:100%}
@keyframes pulso{50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){#carga i{animation:none}}
@media (prefers-color-scheme:dark){#carga{background:#0B1424}#carga b{color:#FFE374}#carga i{background:#0F1A2D}}
</style><div id="carga" role="status" aria-label="Cargando Tuki"><b>Tuki</b><i class="t"></i><i></i><i></i><i class="t"></i><i></i></div>`;
  html = html.replace('<div id="root"></div>', `<div id="root">${carga}</div>`);
}
writeFileSync(ruta, html);
console.log('index.html ajustado:', ruta);

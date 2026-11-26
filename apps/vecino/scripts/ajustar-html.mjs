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
  '<meta name="description" content="Encontrá comercios de Rafaela. Comprá comida, productos para mascotas y más, o reservá servicios en Tuki." />',
  '<link rel="preconnect" href="https://eikipkjfbwibdullbjrh.supabase.co" crossorigin />',
].filter((t) => !html.includes(t));
if (extra.length) html = html.replace('</head>', `${extra.join('\n')}\n</head>`);
if (!html.includes('name="theme-color"')) {
  html = html.replace('</head>', '<meta name="theme-color" content="#002D69" />\n</head>');
}
writeFileSync(ruta, html);
console.log('index.html ajustado:', ruta);

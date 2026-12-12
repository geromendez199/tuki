// Descarga todos los archivos de los buckets de Storage de Supabase a una carpeta local.
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/respaldo-storage.mjs <carpeta-destino>
// Corre en el respaldo de GitHub Actions; la clave de servicio nunca sale de los secretos del repositorio.
import { createClient } from '@supabase/supabase-js';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const destino = process.argv[2];
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!destino || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Faltan la carpeta destino, SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}
const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function listar(bucket, prefijo = '') {
  const rutas = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await sb.storage.from(bucket).list(prefijo, { limit: 1000, offset });
    if (error) throw error;
    for (const o of data) {
      const ruta = prefijo ? `${prefijo}/${o.name}` : o.name;
      // Las carpetas vienen sin id: se recorren.
      if (o.id === null) rutas.push(...(await listar(bucket, ruta)));
      else rutas.push(ruta);
    }
    if (data.length < 1000) return rutas;
  }
}

const { data: buckets, error } = await sb.storage.listBuckets();
if (error) throw error;
let total = 0;
for (const b of buckets) {
  for (const ruta of await listar(b.name)) {
    const { data, error: e } = await sb.storage.from(b.name).download(ruta);
    if (e) throw new Error(`${b.name}/${ruta}: ${e.message}`);
    const archivo = join(destino, b.name, ruta);
    await mkdir(dirname(archivo), { recursive: true });
    await writeFile(archivo, Buffer.from(await data.arrayBuffer()));
    total++;
  }
  console.log(`bucket ${b.name}: listo`);
}
console.log(`${total} archivos descargados de ${buckets.length} buckets.`);

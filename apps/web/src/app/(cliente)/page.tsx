import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { JsonLd } from '@/components/JsonLd';
import { Portada } from '@/components/landing/portada/Portada';
import { COOKIE_APERTURA } from '@/components/landing/portada/cookie';
import { COOKIE_CIUDAD } from '@/lib/ciudad';
import { listarCiudadesActivas } from '@/lib/ciudad-servidor';
import { jsonLdSitio } from '@/lib/datos-estructurados';
import { metaPagina } from '@/lib/meta';

export const metadata: Metadata = metaPagina({
  titulo: 'Tuki · Reservá cancha de fútbol 5, pádel o tenis',
  descripcion: 'Mirá los horarios libres de las canchas de tu ciudad y reservá online. Fútbol 5, pádel y tenis en Argentina. Si tenés un local, cargá tus canchas y horarios.',
  ruta: '/',
});

export default async function Home() {
  const [almacen, ciudades] = await Promise.all([cookies(), listarCiudadesActivas()]);
  const slug = almacen.get(COOKIE_CIUDAD)?.value;
  const ciudad = ciudades.find((c) => c.slug === slug);
  // Primera visita de la sesión: se muestra la apertura. Después, la cookie de sesión la omite sin parpadeo.
  const conApertura = !almacen.has(COOKIE_APERTURA);
  return (
    <main className="flex flex-1 flex-col">
      <JsonLd datos={jsonLdSitio()} />
      <Portada ciudad={ciudad ? `${ciudad.nombre}, Argentina` : 'Argentina'} conApertura={conApertura} />
    </main>
  );
}

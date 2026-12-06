import type { Metadata } from 'next';
import { supabase } from '@tuki/core/src/backend/cliente';
import { Navegacion } from '@/components/landing/Navegacion';
import { Hero } from '@/components/landing/Hero';
import { Metricas } from '@/components/landing/Metricas';
import { Caracteristicas } from '@/components/landing/Caracteristicas';
import { ComoFunciona } from '@/components/landing/ComoFunciona';
import { Preguntas } from '@/components/landing/Preguntas';
import { PieLanding } from '@/components/landing/PieLanding';
import { categoriasActivas, listarBusquedas, listarTorneos } from '@/lib/publico';

export const metadata: Metadata = {
  title: 'Tuki · Reservá tu cancha',
  description: 'Fútbol 5, pádel y tenis en Rafaela y Madrid. Reservá el horario, compartí tu turno y encontrá equipo o rival.',
};

// Conteos reales de la base (lectura pública). Si falla o es cero, la sección no muestra ese dato.
async function conteos() {
  const [{ count: locales }, { count: ciudades }, categorias] = await Promise.all([
    supabase.from('venues').select('id', { count: 'exact', head: true }).eq('estado', 'activo'),
    supabase.from('cities').select('id', { count: 'exact', head: true }).eq('activa', true),
    categoriasActivas(),
  ]);
  return { locales: locales ?? 0, ciudades: ciudades ?? 0, deportes: categorias.length };
}

// Datos reales para el bento: el torneo más próximo con cupos y las búsquedas publicadas (todas las ciudades).
async function datosBento() {
  const [{ torneos }, { busquedas }] = await Promise.all([listarTorneos({}), listarBusquedas({})]);
  const torneo = torneos.find((t) => t.cuposLibres > 0) ?? torneos[0] ?? null;
  return { torneo, busquedas: busquedas.slice(0, 2) };
}

export default async function Home() {
  const [{ locales, ciudades, deportes }, { torneo, busquedas }] = await Promise.all([conteos(), datosBento()]);
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden">
      {/* Sin JavaScript no hay revelado: el contenido queda visible. */}
      <noscript>
        <style>{'.revelar{opacity:1!important;transform:none!important}'}</style>
      </noscript>
      <Navegacion />
      <main className="flex flex-1 flex-col">
        <Hero />
        <Metricas deportes={deportes} locales={locales} ciudades={ciudades} />
        <Caracteristicas torneo={torneo} busquedas={busquedas} />
        <ComoFunciona />
        <Preguntas />
      </main>
      <PieLanding />
    </div>
  );
}

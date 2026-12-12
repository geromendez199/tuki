import type { Metadata } from 'next';
import { BotonEnlace } from '@/components/cartel/Boton';
import { PantallaEstado } from '@/components/cartel/PantallaEstado';
import { Icono } from '@/components/Icon';
import { ENLACE_WHATSAPP_TUKI } from '@/lib/contacto';

export const metadata: Metadata = {
  title: 'Página no encontrada · Tuki',
  description: 'La dirección no existe o el enlace venció. Volvé al inicio o buscá turnos.',
  robots: { index: false, follow: false },
};

// 404 dentro del cascarón del cliente (menú y pie): locales o torneos que no existen.
export default function NoEncontrado() {
  return (
    <PantallaEstado
      tipo="perdida"
      antetitulo="Error 404"
      titulo="No encontramos esa página."
      texto="Puede que el enlace esté vencido o que la dirección tenga un error."
      acciones={
        <>
          <BotonEnlace href="/" variante="acento" sombra>Volver al inicio</BotonEnlace>
          <BotonEnlace href="/reservar" variante="inverso">Ver turnos</BotonEnlace>
        </>
      }
      pie={
        <a href={ENLACE_WHATSAPP_TUKI} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 text-base text-sobre-bloque underline underline-offset-4">
          <Icono nombre="whatsapp" className="size-5" />
          ¿Necesitás ayuda? Escribinos por WhatsApp<span className="sr-only"> (se abre en otra pestaña)</span>
        </a>
      }
    />
  );
}

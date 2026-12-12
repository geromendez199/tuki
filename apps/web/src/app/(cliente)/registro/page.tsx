import { FormularioCuenta } from '@/components/FormularioCuenta';
import type { Metadata } from 'next';
import { metaPagina } from '@/lib/meta';

export const metadata: Metadata = metaPagina({ titulo: 'Crear cuenta · Tuki', descripcion: 'Creá tu cuenta de Tuki para reservar turnos y seguir tus reservas.', ruta: '/registro', indexar: false });

export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const volver = Array.isArray(p.volver) ? p.volver[0] : p.volver;
  return <FormularioCuenta modo="registrarse" volver={volver} />;
}

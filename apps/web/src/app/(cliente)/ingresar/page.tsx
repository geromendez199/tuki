import { FormularioCuenta } from '@/components/FormularioCuenta';
import type { Metadata } from 'next';
import { metaPagina } from '@/lib/meta';

export const metadata: Metadata = metaPagina({ titulo: 'Ingresar · Tuki', descripcion: 'Entrá a tu cuenta de Tuki para ver tus turnos o administrar tu local.', ruta: '/ingresar', indexar: false });

export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const volver = Array.isArray(p.volver) ? p.volver[0] : p.volver;
  return <FormularioCuenta modo="ingresar" volver={volver} />;
}

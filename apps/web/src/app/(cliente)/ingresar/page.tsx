import { FormularioCuenta } from '@/components/FormularioCuenta';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Ingresar · Tuki', robots: { index: false, follow: true } };

export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const volver = Array.isArray(p.volver) ? p.volver[0] : p.volver;
  return <FormularioCuenta modo="ingresar" volver={volver} />;
}

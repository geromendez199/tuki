import { FormularioCuenta } from '@/components/FormularioCuenta';

export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const volver = Array.isArray(p.volver) ? p.volver[0] : p.volver;
  return <FormularioCuenta modo="registrarse" volver={volver} />;
}

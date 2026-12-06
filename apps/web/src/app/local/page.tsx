import { redirect } from 'next/navigation';

// La edición del local vive en el panel (/panel/local). Esta ruta se mantiene para enlaces existentes.
export default function PaginaLocalRedirect() {
  redirect('/panel/local');
}

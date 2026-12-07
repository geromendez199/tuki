import { redirect } from 'next/navigation';

// Ruta de compatibilidad: la ciudad se elige desde el selector del menú. Los links viejos llegan a /reservar.
export default function PaginaCiudad() {
  redirect('/reservar');
}

import { EnlaceAdmin } from './admin/EnlaceAdmin';

// Pie común. Aclara que los locales y datos de ejemplo son ficticios.
export function Pie() {
  return (
    <footer className="flex flex-col gap-3 border-t border-linea pt-6 text-sm text-texto-2">
      <p>Tuki · Reservas de canchas en Argentina y España.</p>
      <EnlaceAdmin />
    </footer>
  );
}

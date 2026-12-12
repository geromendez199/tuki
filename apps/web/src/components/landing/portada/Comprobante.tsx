import { ComprobanteReserva } from '@/components/cartel/ComprobanteReserva';

// Comprobante de reserva rotulado "Ejemplo": local, cancha, horario y código ficticios.
// Estado real de la app ("Esperando seña"); el borde perforado sale de una máscara CSS, no de imágenes.

const FILAS: Array<[string, string]> = [
  ['Local', 'Complejo Ejemplo'],
  ['Cancha', 'Cancha 2 · Pádel'],
  ['Día', 'Sábado'],
  ['Horario', '21:00 a 22:00'],
  ['Seña', '$ 8.400'],
];

export function Comprobante({ className }: { className?: string }) {
  return (
    <ComprobanteReserva
      etiqueta="Comprobante de reserva de ejemplo"
      titulo="Tu turno"
      filas={FILAS}
      estado={{ texto: 'Esperando seña', tono: 'alerta' }}
      codigo={{ etiqueta: 'Código de ejemplo', valor: 'K7Q4MX' }}
      ejemplo
      sombra
      className={`lp-comprobante ${className ?? ''}`}
    />
  );
}

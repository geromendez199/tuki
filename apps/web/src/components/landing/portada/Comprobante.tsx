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
    <section aria-label="Comprobante de reserva de ejemplo" className={`lp-comprobante ${className ?? ''}`}>
      <div className="lp-comprobante__papel">
        <p className="lp-comprobante__titulo">Tu turno</p>
        <dl className="lp-comprobante__datos">
          {FILAS.map(([k, v]) => (
            <div key={k} className="lp-comprobante__fila">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div className="lp-comprobante__fila">
            <dt>Estado</dt>
            <dd><span className="lp-estado">Esperando seña</span></dd>
          </div>
        </dl>
        <div className="lp-comprobante__codigo">
          <span>Código de ejemplo</span>
          <strong>K7Q4MX</strong>
        </div>
        <span className="lp-comprobante__sello" aria-hidden="true">EJEMPLO</span>
      </div>
    </section>
  );
}

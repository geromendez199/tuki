import type { ReactNode } from 'react';

// Comprobante de reserva del kit: borde inferior perforado, líneas punteadas hasta el valor, estado con su etiqueta
// (texto, borde y fondo) y código. `ejemplo` lo rotula como ilustrativo (portada); en modo real no lleva sello.

export type TonoEstado = 'alerta' | 'ok' | 'error' | 'neutro';

export function EtiquetaEstado({ tono, children }: { tono: TonoEstado; children: ReactNode }) {
  return <span className={`ct-estado ct-estado--${tono}`}>{children}</span>;
}

export function ComprobanteReserva({
  titulo,
  filas,
  estado,
  codigo,
  ejemplo,
  sombra,
  etiqueta,
  className,
  children,
}: {
  titulo: string;
  filas: Array<[string, ReactNode]>;
  estado?: { texto: string; tono: TonoEstado };
  /** Etiqueta y valor del código; `accion` va al lado (por ejemplo, copiar). */
  codigo?: { etiqueta: string; valor: string; accion?: ReactNode; /** Lectura para lectores de pantalla (por ejemplo, letra por letra). */ leido?: string };
  ejemplo?: boolean;
  sombra?: boolean;
  /** Nombre accesible de la sección. */
  etiqueta: string;
  className?: string;
  /** Contenido extra dentro del papel, debajo del código. */
  children?: ReactNode;
}) {
  return (
    <section aria-label={etiqueta} className={['ct-comprobante', sombra && 'ct-comprobante--sombra', !ejemplo && 'ct-comprobante--real', className].filter(Boolean).join(' ')}>
      <div className="ct-comprobante__papel">
        <p className="ct-comprobante__titulo">{titulo}</p>
        <dl className="ct-comprobante__datos">
          {filas.map(([k, v]) => (
            <div key={k} className="ct-comprobante__fila">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          {estado ? (
            <div className="ct-comprobante__fila">
              <dt>Estado</dt>
              <dd><EtiquetaEstado tono={estado.tono}>{estado.texto}</EtiquetaEstado></dd>
            </div>
          ) : null}
        </dl>
        {codigo ? (
          <div className="ct-comprobante__codigo">
            <span>{codigo.etiqueta}</span>
            {codigo.leido ? (
              <>
                <span className="sr-only">{codigo.leido}</span>
                <strong aria-hidden="true">{codigo.valor}</strong>
              </>
            ) : (
              <strong>{codigo.valor}</strong>
            )}
            {codigo.accion}
          </div>
        ) : null}
        {children}
        {ejemplo ? <span className="ct-comprobante__sello" aria-hidden="true">EJEMPLO</span> : null}
      </div>
    </section>
  );
}

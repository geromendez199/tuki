import { Icono } from '@/components/Icon';

/** Error de carga con reintento. El mensaje explica qué pasó sin jerga técnica. */
export function EstadoError({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl border border-linea bg-superficie px-6 py-12 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-error-suave text-error">
        <Icono nombre="alerta" className="size-6" />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-lg font-semibold tracking-tight text-texto">No pudimos cargar esta parte.</p>
        <p className="text-base text-texto-2">{mensaje}</p>
      </div>
      <button
        type="button"
        onClick={onReintentar}
        className="inline-flex min-h-12 items-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave"
      >
        Reintentar
      </button>
    </div>
  );
}

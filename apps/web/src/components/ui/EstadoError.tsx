import { Ilustracion } from '@/components/cartel/Ilustracion';
import { Boton } from '@/components/cartel/Boton';

/** Error de carga con reintento: la pelota quedó en la red (decorativa). El mensaje explica qué pasó sin jerga técnica.
 *  Sirve en los tres niveles: sin sombra dura ni tamaños grandes. */
export function EstadoError({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-sm border-2 border-error bg-superficie px-6 py-10 text-center">
      <Ilustracion tipo="error" className="w-28 text-texto-2" />
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-base font-bold text-texto">No pudimos cargar esta parte.</p>
        <p className="text-base text-texto-2">{mensaje}</p>
      </div>
      <Boton variante="secundario" onClick={onReintentar}>Reintentar</Boton>
    </div>
  );
}

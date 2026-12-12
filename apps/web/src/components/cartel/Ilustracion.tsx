import { PlanoCancha } from './PlanoCancha';
import { Pelota } from './Pelota';

// Ilustraciones de estado, armadas solo con el plano de cancha (líneas, currentColor) y la pelota del kit.
// Sin personas, sin degradados y sin texto dentro del SVG. Decorativas: el mensaje siempre va escrito al lado.
//   vacio: cancha libre, la pelota quieta en un rincón.
//   error: la pelota quedó en la red.
//   perdida (404): la pelota se fue afuera de la cancha.
export type TipoIlustracion = 'vacio' | 'error' | 'perdida';

const POSICION: Record<TipoIlustracion, string> = {
  vacio: 'right-[6%] bottom-[8%] w-[16%]',
  error: 'left-[44%] top-[36%] w-[14%]',
  perdida: 'right-0 top-0 w-[16%]',
};

export function Ilustracion({ tipo, className }: { tipo: TipoIlustracion; className?: string }) {
  const deporte = tipo === 'vacio' ? 'padel' : tipo === 'error' ? 'tenis' : 'futbol5';
  return (
    <div aria-hidden="true" className={['relative', className].filter(Boolean).join(' ')}>
      {/* En "perdida" la cancha deja lugar arriba a la derecha: la pelota queda afuera de las líneas pero dentro de la caja. */}
      <PlanoCancha deporte={deporte} className={tipo === 'perdida' ? 'mt-[14%] h-auto w-[86%]' : 'h-auto w-full'} />
      <Pelota sombra="none" className={`absolute h-auto ${POSICION[tipo]}`} />
    </div>
  );
}

import { Ilustracion } from '@/components/cartel/Ilustracion';
import { Boton } from '@/components/cartel/Boton';

type Props = {
  titulo: string;
  texto?: string;
  accion?: { texto: string; onClick: () => void };
};

/** Estado vacío: cancha libre en línea (decorativa), un mensaje claro y la acción del kit cuando hay algo que hacer.
 *  Sirve en los tres niveles: sin sombra dura ni tamaños grandes. */
export function EstadoVacio({ titulo, texto, accion }: Props) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-sm border-2 border-dashed border-control-borde px-6 py-10 text-center">
      <Ilustracion tipo="vacio" className="w-28 text-marca" />
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-base font-bold text-texto">{titulo}</p>
        {texto ? <p className="text-base text-texto-2">{texto}</p> : null}
      </div>
      {accion ? <Boton onClick={accion.onClick}>{accion.texto}</Boton> : null}
    </div>
  );
}

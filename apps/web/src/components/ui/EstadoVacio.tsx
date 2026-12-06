import type { ComponentProps } from 'react';
import { Icono } from '@/components/Icon';

type Nombre = ComponentProps<typeof Icono>['nombre'];

type Props = {
  icono: Nombre;
  titulo: string;
  texto?: string;
  accion?: { texto: string; onClick: () => void };
};

/** Estado vacío centrado: un icono sutil, un mensaje claro y un botón píldora cuando hay algo que hacer. */
export function EstadoVacio({ icono, titulo, texto, accion }: Props) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-control-borde px-6 py-12 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-marca-suave text-marca">
        <Icono nombre={icono} className="size-6" />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-lg font-semibold tracking-tight text-texto">{titulo}</p>
        {texto ? <p className="text-base text-texto-2">{texto}</p> : null}
      </div>
      {accion ? (
        <button
          type="button"
          onClick={accion.onClick}
          className="inline-flex min-h-12 items-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]"
        >
          {accion.texto}
        </button>
      ) : null}
    </div>
  );
}

'use client';

import type { ReactNode } from 'react';
import { useVisible } from './useVisible';

type Props = { as?: 'div' | 'li'; retraso?: number; className?: string; children: ReactNode };

/** Revelado al hacer scroll: desplazamiento de 24 px y opacidad, una sola vez. Ver `.revelar` en globals.css. */
export function Revelar({ as = 'div', retraso = 0, className = '', children }: Props) {
  const { ref, visible } = useVisible<HTMLDivElement & HTMLLIElement>();
  const clases = `revelar ${visible ? 'visible' : ''} ${className}`.trim();
  const estilo = { transitionDelay: `${retraso}ms` };
  if (as === 'li') {
    return <li ref={ref} className={clases} style={estilo}>{children}</li>;
  }
  return <div ref={ref} className={clases} style={estilo}>{children}</div>;
}

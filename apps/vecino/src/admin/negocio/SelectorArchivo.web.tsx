// Botón para elegir un archivo en el navegador (PDF o imagen).
import { createElement } from 'react';
import type { PropsSelectorArchivo } from './SelectorArchivo';

export function SelectorArchivo({ onElegir, deshabilitado }: PropsSelectorArchivo) {
  return createElement('input', {
    type: 'file',
    accept: 'application/pdf,image/jpeg,image/png,image/webp',
    disabled: deshabilitado,
    'aria-label': 'Elegir un documento para subir',
    style: { fontSize: 16, padding: 8, maxWidth: '100%' },
    onChange: (e: { target: { files: FileList | null; value: string } }) => {
      const f = e.target.files?.[0];
      if (f) onElegir(f);
      e.target.value = '';
    },
  });
}

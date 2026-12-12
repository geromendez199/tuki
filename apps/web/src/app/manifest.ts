import type { MetadataRoute } from 'next';
import { paleta } from '@tuki/core/src/ui/tokens';

// Manifiesto para instalar Tuki en la pantalla de inicio (Android y Chrome de escritorio).
// En iPhone la instalación usa apple-icon.png (app/apple-icon.png), que es opaco a propósito.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tuki · turnos y reservas',
    short_name: 'Tuki',
    description: 'Reservá canchas y turnos en Argentina: fútbol 5, pádel y tenis.',
    lang: 'es-AR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: paleta.marino,
    theme_color: paleta.marino,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
}

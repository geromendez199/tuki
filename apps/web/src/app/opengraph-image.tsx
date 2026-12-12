import { ImageResponse } from 'next/og';
import { paleta } from '@tuki/core/src/ui/tokens';

// Imagen para compartir (WhatsApp, LinkedIn, redes). Usa solo los colores de marca del sistema.
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Tuki · Reservá tu cancha en menos de un minuto';

export default function ImagenCompartir() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: '80px',
          background: paleta.papel,
          color: paleta.tinta,
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 40, fontWeight: 700, color: paleta.marino }}>
          <div style={{ display: 'flex', width: 14, height: 44, background: paleta.amarillo, borderRadius: 4 }} />
          TUKI
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', fontSize: 88, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            Reservá tu cancha en menos de un minuto.
          </div>
          <div style={{ display: 'flex', fontSize: 34, color: paleta.tinta2 }}>
            Fútbol 5, pádel y tenis en tu ciudad.
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: paleta.tinta2 }}>tuki-app.com.ar</div>
      </div>
    ),
    { ...size },
  );
}

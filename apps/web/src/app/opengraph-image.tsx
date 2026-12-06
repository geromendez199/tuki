import { ImageResponse } from 'next/og';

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
          background: '#FBF8F1',
          color: '#101B30',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 40, fontWeight: 700, color: '#002D69' }}>
          <div style={{ display: 'flex', width: 14, height: 44, background: '#FFE374', borderRadius: 4 }} />
          TUKI
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', fontSize: 88, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            Reservá tu cancha en menos de un minuto.
          </div>
          <div style={{ display: 'flex', fontSize: 34, color: '#4A5468' }}>
            Fútbol 5, pádel y tenis en Rafaela y Madrid.
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: '#4A5468' }}>tuki-app.com.ar</div>
      </div>
    ),
    { ...size },
  );
}

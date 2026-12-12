'use client';

import { Boton, BotonEnlace } from '@/components/cartel/Boton';
import { PantallaEstado } from '@/components/cartel/PantallaEstado';

// Error de una ruta fuera del cascarón del cliente. No muestra el mensaje técnico: la causa queda en los registros del servidor.
export default function ErrorDeRuta({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PantallaEstado
      tipo="error"
      conLogo
      antetitulo="Algo salió mal"
      titulo="No pudimos mostrar esta página."
      texto="Probá de nuevo. Si sigue igual, volvé en unos minutos."
      acciones={
        <>
          <Boton variante="acento" sombra onClick={reset}>Probar de nuevo</Boton>
          <BotonEnlace href="/" variante="inverso">Volver al inicio</BotonEnlace>
        </>
      }
    />
  );
}

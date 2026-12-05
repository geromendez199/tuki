import { View } from 'react-native';
import { Pantalla, Encabezado } from '@tuki/core/src/ui/Estructura';
import { EstadoVacio } from '@tuki/core/src/ui/Estados';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { espacio } from '@tuki/core/src/ui/tokens';

// Pantalla provisoria del pivot a turnos. No muestra canchas ni precios: todavía no hay locales activos.
// Se reemplaza cuando el flujo de reserva (Fase 2) esté conectado a disponibilidad real.
export default function Inicio() {
  return (
    <Pantalla>
      <View style={{ paddingTop: espacio[4] }}>
        <TukiLogo size={28} />
      </View>
      <Encabezado titulo="Turnos en Rafaela" bajada="Canchas, lavaderos y servicios por horario." />
      <EstadoVacio
        icono="turno"
        titulo="Las reservas están en construcción"
        texto="Todavía no hay canchas publicadas. Cuando un local se active en Tuki, vas a poder reservar desde acá."
      />
    </Pantalla>
  );
}

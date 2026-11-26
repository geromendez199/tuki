import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, Insignia } from '@tuki/core/src/ui/Estados';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useMiRepartidor } from '@tuki/core/src/backend/consultas';
import type { Vehiculo } from '@tuki/core/src/backend/api';

const VEHICULOS: { id: Vehiculo; texto: string }[] = [
  { id: 'bicicleta', texto: 'Bicicleta' },
  { id: 'moto', texto: 'Moto' },
  { id: 'auto', texto: 'Auto' },
  { id: 'a_pie', texto: 'A pie' },
];
const ESTADO: Record<string, string> = { pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado', suspendido: 'Suspendido' };

export default function CuentaRepartidor() {
  const router = useRouter();
  const rep = useMiRepartidor();
  return (
    <Pantalla conTabs>
      <Encabezado titulo="Cuenta" bajada="Tu perfil de repartidor." />
      {rep.isLoading ? <EstadoCarga filas={2} /> : null}

      {rep.data ? (
        <Seccion titulo="Tu solicitud">
          <Grupo>
            <Fila icono="persona" titulo={rep.data.nombre} detalle={`${rep.data.telefono} · ${VEHICULOS.find((v) => v.id === rep.data!.vehiculo)?.texto}`} derecha={<Insignia texto={ESTADO[rep.data.estado]} tono={rep.data.estado === 'aprobado' ? 'ok' : rep.data.estado === 'pendiente' ? 'neutro' : 'alerta'} />} />
          </Grupo>
          {rep.data.motivo ? <Aviso tono="alerta" texto={`Motivo: ${rep.data.motivo}`} /> : null}
        </Seccion>
      ) : null}

      <Aviso texto="Tuki no está incorporando repartidores. Los comercios habilitados hacen sus propios envíos." />

      <Seccion titulo="Tu cuenta">
        <Grupo>
          <Fila icono="llave" titulo="Tu cuenta" detalle="Email e inicio de sesión" onPress={() => router.push('/cuenta')} />
          <Fila icono="persona" titulo="Cambiar modo" detalle="Volver a Cliente o pasar a otro modo" onPress={() => router.push('/modo')} />
        </Grupo>
      </Seccion>
      <View style={{ height: espacio[4] }} />
    </Pantalla>
  );
}

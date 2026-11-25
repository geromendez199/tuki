// Equipo del local. El encargado administra personas e invitaciones; el staff solo puede salirse.
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useQuitarMiembro } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { DESCRIPCION_ROL, puedeGestionar } from '@tuki/core/src/domain/equipo';
import { PanelEquipo } from '../../comercio/PanelEquipo';
import { useLocal } from '../../comercio/contexto';

export default function Equipo() {
  const router = useRouter();
  const { roles, localId, localNombre } = useLocal();
  const { userId } = useSesion();
  const salir = useQuitarMiembro();
  const [seguro, setSeguro] = useState(false);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/comercio/resumen'));
  const barra = <BarraSuperior titulo="Equipo" subtitulo={localNombre ?? undefined} onVolver={volver} />;
  if (!localId) return <Pantalla barra={barra}><EstadoVacio icono="tienda" titulo="Sin local vinculado" texto="Vinculá tu local desde Cuenta." /></Pantalla>;
  const gestiona = puedeGestionar(roles, localId);
  return (
    <Pantalla barra={barra}>
      {gestiona ? (
        <PanelEquipo localId={localId} modo="comercio" />
      ) : (
        <View style={{ gap: espacio[4], paddingTop: espacio[5] }}>
          <Aviso titulo="Solo el encargado administra el equipo" texto={`Vos sos staff. ${DESCRIPCION_ROL.staff} Si necesitás cambios, pedíselo al encargado del local.`} />
          {seguro ? (
            <View style={{ gap: espacio[2] }}>
              <Aviso tono="alerta" texto="Vas a salir de este local y dejás de ver sus pedidos. Para volver necesitás un código nuevo." />
              {salir.isError ? <Aviso tono="error" texto={mensajeDeError(salir.error)} /> : null}
              <Boton texto="Sí, salir de este local" variante="secundario" ancho cargando={salir.isPending} onPress={() => userId && salir.mutate({ local: localId, usuario: userId }, { onSuccess: () => router.replace('/comercio') })} />
              <Boton texto="No, quedarme" variante="fantasma" ancho onPress={() => setSeguro(false)} />
            </View>
          ) : (
            <Boton texto="Salir de este local" variante="fantasma" ancho onPress={() => setSeguro(true)} />
          )}
          <Texto variante="nota" tono="terciario">Salir no borra tus datos de Tuki, solo tu vínculo con este local.</Texto>
        </View>
      )}
    </Pantalla>
  );
}

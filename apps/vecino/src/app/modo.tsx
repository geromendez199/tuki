import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Grupo, Fila, Seccion } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, Insignia } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useRoles } from '@tuki/core/src/backend/consultas';
import { ENTRADA_MODO, guardarModo, leerModoGuardado, type ModoTuki } from '@tuki/core/src/state/modo';

const NOMBRE: Record<ModoTuki, string> = { cliente: 'Cliente', repartidor: 'Repartidor', comercio: 'Comercio', admin: 'Administración' };

export default function CambiarModo() {
  const router = useRouter();
  const roles = useRoles();
  const actual = leerModoGuardado() ?? 'cliente';
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const ir = (modo: ModoTuki) => {
    guardarModo(modo);
    router.replace(ENTRADA_MODO[modo] as never);
  };
  // Administración aparece solo si el servidor confirma el rol (mis_roles). El modo guardado no da permisos.
  const esOperador = roles.data?.operador === true;

  return (
    <Pantalla barra={<BarraSuperior titulo="Cambiar modo" onVolver={volver} />}>
      <View style={{ paddingTop: espacio[4], gap: espacio[2] }}>
        <Texto variante="cuerpo" tono="secundario">
          Estás usando Tuki como {NOMBRE[actual]}. Tu sesión se mantiene al cambiar.
        </Texto>
      </View>
      <Seccion titulo="Modos disponibles">
        <Grupo>
          <Fila icono="comida" titulo="Cliente" detalle="Comercios, pedidos y turnos" onPress={() => ir('cliente')} derecha={actual === 'cliente' ? <Insignia texto="Actual" /> : undefined} />
          <Fila icono="tienda" titulo="Comercio" detalle="Pedí el alta de tu negocio y seguí tu solicitud" onPress={() => ir('comercio')} derecha={actual === 'comercio' ? <Insignia texto="Actual" /> : undefined} />
          {esOperador ? (
            <Fila icono="llave" titulo="Administración" detalle="Altas y precios de todos los locales" onPress={() => ir('admin')} derecha={actual === 'admin' ? <Insignia texto="Actual" /> : undefined} />
          ) : null}
        </Grupo>
      </Seccion>
      {roles.isLoading ? <EstadoCarga filas={1} etiqueta="Revisando tus permisos" /> : null}
      <Aviso tono="info" titulo="Repartidor" texto="Todavía no está disponible. Lo habilitamos cuando el servicio de entregas esté listo." />
    </Pantalla>
  );
}

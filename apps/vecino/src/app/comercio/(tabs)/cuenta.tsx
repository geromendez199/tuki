import React from 'react';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { useMisAltas } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { useLocal } from '../../../comercio/contexto';

export default function Cuenta() {
  const router = useRouter();
  const { estado } = useSesion();
  const { roles, cargandoRoles } = useLocal();
  const { data: altas } = useMisAltas();

  return (
    <Pantalla conTabs>
      <Encabezado titulo="Cuenta" bajada="Tus vínculos con Tuki." />
      <Seccion titulo="Tu cuenta">
        <Grupo>
          <Fila icono="llave" titulo="Tu cuenta" detalle="Email e inicio de sesión" onPress={() => router.push('/cuenta')} />
          <Fila icono="persona" titulo="Cambiar modo" detalle="Volver a Cliente o pasar a otro modo" onPress={() => router.push('/modo')} />
        </Grupo>
      </Seccion>
      {estado.tipo !== 'lista' ? <BloqueoSesion que="tu cuenta" /> : null}
      {estado.tipo === 'lista' && cargandoRoles ? <EstadoCarga /> : null}
      {estado.tipo === 'lista' && roles ? (
        <>
          <Seccion titulo="Locales que atendés">
            <Grupo>
              {roles.locales.length === 0 ? <Fila icono="tienda" titulo="Ningún local todavía" detalle="Vinculá uno con el código que te dio Tuki." /> : null}
              {roles.locales.map((l) => (
                <Fila key={l.id} icono="tienda" titulo={l.nombre} />
              ))}
              {roles.operador ? <Fila icono="persona" titulo="Atención Tuki" detalle="Podés resolver reclamos de todos los locales." /> : null}
            </Grupo>
          </Seccion>
          <Seccion titulo="Sumar">
            <Grupo>
              <Fila icono="llave" titulo="Vincular con un código" detalle="Para un local o para Atención Tuki" onPress={() => router.push('/comercio/vincular')} />
              <Fila icono="tienda" titulo="Dar de alta un comercio" detalle="Si tu local todavía no está en Tuki" onPress={() => router.push('/comercio/alta')} />
            </Grupo>
          </Seccion>
          {altas && altas.length > 0 ? (
            <Seccion titulo="Tus solicitudes de alta">
              <Grupo>
                {altas.map((a) => (
                  <Fila key={a.id} titulo={`${a.codigo} · ${a.nombreComercial}`} detalle={a.estado === 'pendiente' ? 'Pendiente de verificación' : a.estado} onPress={() => router.push('/comercio/alta')} />
                ))}
              </Grupo>
            </Seccion>
          ) : null}
          <Texto variante="nota" tono="terciario" style={{ marginTop: 24 }}>
            Tu sesión queda guardada de forma segura en este dispositivo.
          </Texto>
        </>
      ) : null}
    </Pantalla>
  );
}

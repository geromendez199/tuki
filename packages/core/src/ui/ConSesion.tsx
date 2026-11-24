// Muestra el contenido solo con sesión. Sin sesión, explica qué pasa y ofrece reintentar; nunca finge datos.
import React from 'react';
import { Boton } from './Boton';
import { EstadoCarga, EstadoVacio } from './Estados';
import { Pantalla } from './Estructura';
import { useSesion } from '../backend/sesion';

export function BloqueoSesion({ que = 'esto' }: { que?: string }) {
  const { estado, reintentar } = useSesion();
  if (estado.tipo === 'cargando') return <EstadoCarga etiqueta="Preparando tu sesión" />;
  if (estado.tipo !== 'sin_sesion') return null;
  const bloqueo = estado.error.tipo === 'acceso_desactivado';
  return (
    <EstadoVacio
      icono={estado.error.tipo === 'sin_conexion' ? 'sinConexion' : 'llave'}
      titulo={bloqueo ? `Todavía no podés ver ${que}` : 'No pudimos iniciar tu sesión'}
      texto={estado.error.message}
      accion={<Boton texto="Reintentar" icono="reiniciar" variante="secundario" ancho onPress={reintentar} />}
    />
  );
}

// Para pantallas completas: si no hay sesión, muestra el bloqueo dentro de una pantalla con su barra.
export function PuertaSesion({
  barra,
  que,
  conTabs,
  children,
}: {
  barra?: React.ReactNode;
  que?: string;
  conTabs?: boolean;
  children: React.ReactNode;
}) {
  const { estado } = useSesion();
  if (estado.tipo === 'lista') return <>{children}</>;
  return (
    <Pantalla barra={barra} conTabs={conTabs}>
      <BloqueoSesion que={que} />
    </Pantalla>
  );
}

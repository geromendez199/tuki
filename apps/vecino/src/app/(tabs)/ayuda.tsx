import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { clienteConsultas, useBorrarMisDatos } from '@tuki/core/src/backend/consultas';
import { supabase } from '@tuki/core/src/backend/cliente';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { espacio } from '@tuki/core/src/ui/tokens';
import { EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaCaso } from '@tuki/core/src/ui/pedidos';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { useMisCasos } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { ATENCION_HORARIO } from '@tuki/core/src/domain/catalog';
import { PieLegal } from '@tuki/core/src/ui/PieLegal';
import { estaAbierto, formatRelativo, proximaApertura } from '@tuki/core/src/domain/clock';

function BorrarDatos() {
  const [paso, setPaso] = useState<'inicio' | 'confirmar' | 'hecho'>('inicio');
  const borrar = useBorrarMisDatos();
  const { vaciar } = useCarrito();
  const { reintentar } = useSesion();
  const confirmar = async () => {
    try {
      await borrar.mutateAsync();
    } catch {
      return;
    }
    // Sesión, caché y pedido en borrador se limpian; la app vuelve a abrir con una sesión nueva.
    await supabase.auth.signOut().catch(() => undefined);
    clienteConsultas.clear();
    vaciar();
    setPaso('hecho');
    reintentar();
  };
  if (paso === 'hecho') return <Aviso tono='ok' titulo='Listo' texto='Borramos tus datos personales. Los pedidos quedan sin dirección y sin tu nombre, por obligaciones comerciales.' />;
  if (paso === 'inicio') {
    return <Boton texto='Borrar mis datos' variante='secundario' icono='reclamo' ancho onPress={() => setPaso('confirmar')} ayuda='Quita tu dirección y tus textos de los pedidos y reclamos, y borra tu cuenta' />;
  }
  return (
    <View style={{ gap: espacio[3] }}>
      <Texto variante='enfasis'>¿Borramos tus datos?</Texto>
      <Texto variante='nota' tono='secundario'>Se quitan tu dirección y las explicaciones de tus reclamos, y se borra tu cuenta. Esto no se puede deshacer. Si tenés un pedido en camino, esperá a que llegue antes de borrar.</Texto>
      {borrar.isError ? <Aviso tono='error' texto={mensajeDeError(borrar.error)} /> : null}
      <Boton texto='Sí, borrar mis datos' variante='peligro' ancho cargando={borrar.isPending} onPress={confirmar} />
      <Boton texto='Cancelar' variante='fantasma' ancho onPress={() => setPaso('inicio')} />
    </View>
  );
}

export default function Ayuda() {
  const router = useRouter();
  const ahora = useAhora();
  const { estado } = useSesion();
  const { data: casos, isLoading, error, refetch, isRefetching } = useMisCasos();
  const abierta = estaAbierto(ATENCION_HORARIO, ahora);
  const abiertos = casos?.filter((c) => c.estado !== 'resuelto') ?? [];
  const anteriores = casos?.filter((c) => c.estado === 'resuelto') ?? [];

  return (
    <Pantalla conTabs refrescando={isRefetching} onRefrescar={() => refetch()}>
      <Encabezado titulo="Ayuda" bajada="Si algo de un pedido salió mal, lo resolvemos acá." />
      <Seccion titulo="Tu cuenta">
        <Grupo>
          <Fila icono="llave" titulo="Tu cuenta" detalle="Crear cuenta o entrar con tu email" onPress={() => router.push('/cuenta')} />
          <Fila icono="persona" titulo="Cambiar modo" detalle="Cliente, repartidor, comercio o administración" onPress={() => router.push('/modo')} />
        </Grupo>
      </Seccion>

      <Seccion titulo="Atención Tuki">
        <Grupo>
          <Fila
            icono="persona"
            titulo={abierta ? 'Atendiendo ahora' : 'Fuera de horario'}
            detalle={
              abierta
                ? 'De lunes a sábado de 9 a 21.'
                : `De lunes a sábado de 9 a 21. Vuelve ${proximaApertura(ATENCION_HORARIO, ahora) ?? 'pronto'}; lo que mandes queda guardado.`
            }
            derecha={<Insignia texto={abierta ? 'En línea' : 'Cerrado'} tono={abierta ? 'ok' : 'neutro'} />}
          />
          <Fila icono="actividad" titulo="Reclamar un pedido" detalle="Abrí el pedido en Actividad y tocá «Falta algo o llegó mal»." onPress={() => router.push('/actividad')} />
        </Grupo>
      </Seccion>

      {estado.tipo !== 'lista' ? <BloqueoSesion que="tus reclamos" /> : null}
      {estado.tipo === 'lista' && isLoading ? <EstadoCarga etiqueta="Cargando tus reclamos" /> : null}
      {error && !casos ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}

      {casos && casos.length === 0 ? (
        <EstadoVacio icono="ok" titulo="No tenés reclamos" texto="Ojalá siga así. Si algo falla, lo vas a poder seguir desde acá." />
      ) : null}

      {abiertos.length > 0 ? (
        <Seccion titulo="Abiertos">
          <Grupo>
            {abiertos.map((c) => (
              <Fila
                key={c.id}
                icono="reclamo"
                titulo={`Falta ${c.items.map((i) => i.nombre).join(', ')}`}
                detalle={`Pedido ${c.pedidoId} · ${formatRelativo(new Date(c.creadoEn))}`}
                derecha={<InsigniaCaso estado={c.estado} />}
                destacado
                onPress={() => router.push(`/caso/${c.id}`)}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}

      {anteriores.length > 0 ? (
        <Seccion titulo="Resueltos">
          <Grupo>
            {anteriores.map((c) => (
              <Fila
                key={c.id}
                titulo={`Falta ${c.items.map((i) => i.nombre).join(', ')}`}
                detalle={`Pedido ${c.pedidoId} · ${formatRelativo(new Date(c.creadoEn))}`}
                onPress={() => router.push(`/caso/${c.id}`)}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}
      <Seccion titulo="Tus datos">
        <BorrarDatos />
      </Seccion>
      <PieLegal />
    </Pantalla>
  );
}

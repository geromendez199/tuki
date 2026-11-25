import React, { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Campo, Chip, GrupoChips, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { espacio } from '@tuki/core/src/ui/tokens';
import {
  useActualizarProducto,
  useAltasAdmin,
  useCanjearInvitacion,
  useCatalogoEditable,
  useRepartidoresAdmin,
  useResolverAlta,
  useResolverRepartidor,
  useRoles,
} from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';

// La administración se usa desde una computadora (decisión del dueño). Es solo una restricción de interfaz:
// los permisos los verifica el servidor en cada función.
const ANCHO_MINIMO_ADMIN = 1024;

export default function Administracion() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (width < ANCHO_MINIMO_ADMIN) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Administración" onVolver={volver} />}>
        <EstadoVacio icono="info" titulo="Abrila desde una computadora" texto="La administración de Tuki se usa en una pantalla de al menos 1024 px: una PC con Windows o una Mac." />
      </Pantalla>
    );
  }
  return (
    <PuertaSesion que="la administración" barra={<BarraSuperior titulo="Administración" onVolver={volver} />}>
      <Panel />
    </PuertaSesion>
  );
}

function Panel() {
  const roles = useRoles();
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (roles.isLoading) return <Pantalla barra={<BarraSuperior titulo="Administración" onVolver={volver} />}><EstadoCarga /></Pantalla>;
  if (!roles.data?.operador) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Administración" onVolver={volver} />}>
        <IngresoAtencion />
      </Pantalla>
    );
  }
  return <PanelAtencion />;
}

function IngresoAtencion() {
  const [codigo, setCodigo] = useState('');
  const canjear = useCanjearInvitacion();
  return (
    <View style={{ paddingTop: espacio[5], gap: espacio[4] }}>
      <Texto variante="titulo">Entrar como Atención</Texto>
      <Texto variante="cuerpo" tono="secundario">
        Este panel es para el equipo de Tuki. Pedí tu código de Atención y pegalo acá.
      </Texto>
      <Campo etiqueta="Código de Atención" valor={codigo} onCambio={setCodigo} placeholder="XXXX-XXXX" autoCapitalize="characters" />
      {canjear.isError ? <Aviso tono="error" texto={mensajeDeError(canjear.error)} /> : null}
      <Boton texto="Entrar" ancho cargando={canjear.isPending} onPress={() => canjear.mutate(codigo)} />
    </View>
  );
}

function PanelAtencion() {
  const [tab, setTab] = useState<'altas' | 'precios' | 'repartidores'>('altas');
  return (
    <Pantalla conTabs={false} barra={<BarraSuperior titulo="Administración" />}>
      <View style={{ paddingTop: espacio[4] }}>
        <Segmentado
          etiqueta="Sección"
          valor={tab}
          onCambio={setTab}
          opciones={[
            { valor: 'altas', texto: 'Altas' },
            { valor: 'precios', texto: 'Precios' },
            { valor: 'repartidores', texto: 'Repartidores' },
          ]}
        />
      </View>
      {tab === 'altas' ? <Altas /> : tab === 'precios' ? <Precios /> : <Repartidores />}
    </Pantalla>
  );
}

function Altas() {
  const altas = useAltasAdmin(true, 'pendiente');
  const resolver = useResolverAlta();
  const [motivo, setMotivo] = useState<Record<string, string>>({});
  if (altas.isLoading) return <EstadoCarga etiqueta="Cargando altas" />;
  const lista = altas.data ?? [];
  if (lista.length === 0) return <EstadoVacio icono="ok" titulo="No hay altas pendientes" texto="Cuando alguien pida dar de alta un negocio, aparece acá." />;
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
      {lista.map((a) => (
        <Seccion key={a.id} titulo={`${a.nombreComercial} · ${a.rubro}`}>
          <Grupo>
            <Fila titulo="Dirección" detalle={`${a.direccion} · ${a.barrio}`} />
            <Fila titulo="Horario" detalle={a.horarioTexto} />
            <Fila titulo="Responsable" detalle={`${a.responsableNombre} · titularidad: ${a.metodo}`} />
          </Grupo>
          <Campo etiqueta="Motivo si se rechaza" valor={motivo[a.id] ?? ''} onCambio={(v) => setMotivo({ ...motivo, [a.id]: v })} />
          {resolver.isError ? <Aviso tono="error" texto={mensajeDeError(resolver.error)} /> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
            <Boton texto="Documentos recibidos" variante="secundario" onPress={() => resolver.mutate({ id: a.id, estado: 'documentos_recibidos' })} />
            <Boton texto="Verificar" onPress={() => resolver.mutate({ id: a.id, estado: 'verificada' })} />
            <Boton
              texto="Rechazar"
              variante="peligro"
              onPress={() => resolver.mutate({ id: a.id, estado: 'rechazada', motivo: motivo[a.id] ?? '' })}
            />
          </View>
        </Seccion>
      ))}
    </View>
  );
}

function Precios() {
  const catalogo = useCatalogoEditable(true);
  const actualizar = useActualizarProducto();
  const locales = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of catalogo.data ?? []) m.set(r.localId, r.localNombre);
    return [...m.entries()];
  }, [catalogo.data]);
  const [localId, setLocalId] = useState<string | null>(null);
  const [edicion, setEdicion] = useState<Record<string, { precio: string; disponible: boolean }>>({});
  if (catalogo.isLoading) return <EstadoCarga etiqueta="Cargando catálogo" />;
  if (catalogo.error) return <Aviso tono="error" texto={mensajeDeError(catalogo.error)} />;
  const actual = localId ?? locales[0]?.[0] ?? null;
  const filas = (catalogo.data ?? []).filter((r) => r.localId === actual);
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
      <GrupoChips etiqueta="Locales">
        {locales.map(([id, nombre]) => (
          <Chip key={id} texto={nombre} seleccionado={id === actual} onPress={() => setLocalId(id)} />
        ))}
      </GrupoChips>
      {actualizar.isError ? <Aviso tono="error" texto={mensajeDeError(actualizar.error)} /> : null}
      {filas.map((r) => {
        const e = edicion[r.itemId] ?? { precio: String(r.precio / 100), disponible: r.disponible };
        return (
          <View key={r.itemId} style={{ gap: espacio[2], paddingVertical: espacio[2], borderBottomWidth: 1, borderColor: '#E5DECF' }}>
            <Texto variante="enfasis">{r.nombre}</Texto>
            <Campo etiqueta="Precio ($)" valor={e.precio} onCambio={(v) => setEdicion({ ...edicion, [r.itemId]: { ...e, precio: v } })} teclado="numeric" />
            <GrupoChips etiqueta="Disponibilidad">
              <Chip texto="Disponible" seleccionado={e.disponible} onPress={() => setEdicion({ ...edicion, [r.itemId]: { ...e, disponible: true } })} />
              <Chip texto="Agotado" seleccionado={!e.disponible} onPress={() => setEdicion({ ...edicion, [r.itemId]: { ...e, disponible: false } })} />
            </GrupoChips>
            <Boton
              texto={`Guardar ${formatPesos(Math.round(Number(e.precio.replace(',', '.')) * 100) || 0)}`}
              variante="secundario"
              cargando={actualizar.isPending && actualizar.variables?.itemId === r.itemId}
              onPress={() =>
                actualizar.mutate({
                  itemId: r.itemId,
                  precio: Math.round(Number(e.precio.replace(',', '.')) * 100),
                  disponible: e.disponible,
                })
              }
            />
          </View>
        );
      })}
    </View>
  );
}

const ESTADO_REP: Record<string, string> = { pendiente: 'Pendiente', aprobado: 'Aprobado', rechazado: 'Rechazado', suspendido: 'Suspendido' };

function Repartidores() {
  const lista = useRepartidoresAdmin(true);
  const resolver = useResolverRepartidor();
  const [motivo, setMotivo] = useState<Record<string, string>>({});
  if (lista.isLoading) return <EstadoCarga etiqueta="Cargando repartidores" />;
  if (lista.error) return <Aviso tono="error" texto={mensajeDeError(lista.error)} />;
  const filas = lista.data ?? [];
  if (filas.length === 0) return <EstadoVacio icono="reparto" titulo="Todavía no hay solicitudes" texto="Cuando alguien pida ser repartidor desde la app, aparece acá." />;
  return (
    <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
      {resolver.isError ? <Aviso tono="error" texto={mensajeDeError(resolver.error)} /> : null}
      {filas.map((r) => (
        <Seccion key={r.usuarioId} titulo={`${r.nombre} · ${r.vehiculo.replace('_', ' ')}`}>
          <Grupo>
            <Fila titulo="Teléfono" detalle={r.telefono} derecha={<Insignia texto={ESTADO_REP[r.estado]} tono={r.estado === 'aprobado' ? 'ok' : r.estado === 'pendiente' ? 'neutro' : 'alerta'} />} />
            {r.motivo ? <Fila titulo="Motivo" detalle={r.motivo} /> : null}
            <Fila titulo="Disponible ahora" detalle={r.disponible ? 'Sí' : 'No'} />
          </Grupo>
          {r.estado !== 'rechazado' ? (
            <Campo etiqueta="Motivo (para rechazar o suspender)" valor={motivo[r.usuarioId] ?? ''} onCambio={(v) => setMotivo({ ...motivo, [r.usuarioId]: v })} />
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
            {r.estado !== 'aprobado' ? <Boton texto="Aprobar" onPress={() => resolver.mutate({ usuario: r.usuarioId, estado: 'aprobado' })} /> : null}
            {r.estado === 'pendiente' ? <Boton texto="Rechazar" variante="peligro" onPress={() => resolver.mutate({ usuario: r.usuarioId, estado: 'rechazado', motivo: motivo[r.usuarioId] })} /> : null}
            {r.estado === 'aprobado' ? <Boton texto="Suspender" variante="peligro" onPress={() => resolver.mutate({ usuario: r.usuarioId, estado: 'suspendido', motivo: motivo[r.usuarioId] })} /> : null}
          </View>
        </Seccion>
      ))}
    </View>
  );
}

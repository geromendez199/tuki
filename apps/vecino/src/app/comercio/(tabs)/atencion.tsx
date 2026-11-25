import React, { useState } from 'react';
import { View } from 'react-native';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Campo, Chip, GrupoChips, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaCaso, montoCaso } from '@tuki/core/src/ui/pedidos';
import { tactil } from '@tuki/core/src/ui/tactil';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import {
  useAccionCaso,
  useActualizarProducto,
  useAltasAdmin,
  useCasosAtencion,
  useCatalogoEditable,
  useResolverAlta,
} from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import type { AltaAdmin, ProductoAdmin } from '@tuki/core/src/backend/api';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { formatPesos, pesos } from '@tuki/core/src/domain/money';
import { METODOS_TITULARIDAD, pasosAlta } from '@tuki/core/src/domain/alta';
import type { Caso } from '@tuki/core/src/domain/types';
import { useLocal } from '../../../comercio/contexto';

type Seccion = 'reclamos' | 'altas' | 'catalogo';

export default function Atencion() {
  const { estado } = useSesion();
  const { roles } = useLocal();
  const operador = !!roles?.operador;
  const tieneLocal = (roles?.locales.length ?? 0) > 0;
  const opciones: { valor: Seccion; texto: string }[] = operador
    ? [
        { valor: 'reclamos', texto: 'Reclamos' },
        { valor: 'altas', texto: 'Altas' },
        { valor: 'catalogo', texto: 'Catálogo' },
      ]
    : [{ valor: 'catalogo', texto: 'Catálogo' }];
  const [seccion, setSeccion] = useState<Seccion>(operador ? 'reclamos' : 'catalogo');
  const seccionActiva = opciones.some((o) => o.valor === seccion) ? seccion : opciones[0].valor;

  return (
    <Pantalla conTabs>
      <Encabezado titulo={operador ? 'Atención' : 'Catálogo'} bajada={operador ? 'Reclamos, altas y precios de todos los locales.' : 'Precios y disponibilidad de tu local.'} />
      {estado.tipo !== 'lista' ? <BloqueoSesion que="esta sección" /> : null}
      {estado.tipo === 'lista' && !operador && !tieneLocal ? (
        <EstadoVacio icono="llave" titulo="Sin acceso" texto="Esta sección aparece cuando tu cuenta está vinculada a un local o a Atención." />
      ) : null}
      {estado.tipo === 'lista' && (operador || tieneLocal) ? (
        <View style={{ marginTop: espacio[4] }}>
          <Segmentado etiqueta="Sección" valor={seccionActiva} onCambio={setSeccion} opciones={opciones} />
        </View>
      ) : null}
      {estado.tipo === 'lista' && seccionActiva === 'reclamos' && operador ? <Reclamos /> : null}
      {estado.tipo === 'lista' && seccionActiva === 'altas' && operador ? <Altas /> : null}
      {estado.tipo === 'lista' && seccionActiva === 'catalogo' && (operador || tieneLocal) ? <Catalogo /> : null}
    </Pantalla>
  );
}

function Reclamos() {
  const { data: casos, isLoading, error, refetch } = useCasosAtencion(true);
  const abiertos = (casos ?? []).filter((c) => c.estado !== 'resuelto').sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
  if (isLoading) return <EstadoCarga etiqueta="Cargando reclamos" />;
  if (error && !casos) return <EstadoError error={error} onReintentar={() => refetch()} />;
  return (
    <Seccion titulo={abiertos.length ? `Para resolver · ${abiertos.length}` : 'Para resolver'}>
      {abiertos.length === 0 ? (
        <EstadoVacio icono="ok" titulo="Todo resuelto" texto="No hay reclamos abiertos." />
      ) : (
        abiertos.map((c) => <TarjetaReclamo key={c.id} caso={c} />)
      )}
    </Seccion>
  );
}

function Altas() {
  const [estado, setEstado] = useState<'pendiente' | 'documentos_recibidos' | 'verificada' | 'rechazada'>('pendiente');
  const { data: altas, isLoading, error, refetch } = useAltasAdmin(true, estado);
  return (
    <>
      <View style={{ marginTop: espacio[4] }}>
        <GrupoChips etiqueta="Estado de las altas">
          {(['pendiente', 'documentos_recibidos', 'verificada', 'rechazada'] as const).map((e) => (
            <Chip
              key={e}
              texto={{ pendiente: 'Pendientes', documentos_recibidos: 'Con documentos', verificada: 'Verificadas', rechazada: 'Rechazadas' }[e]}
              seleccionado={estado === e}
              onPress={() => setEstado(e)}
            />
          ))}
        </GrupoChips>
      </View>
      {isLoading ? <EstadoCarga etiqueta="Cargando altas" /> : null}
      {error && !altas ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}
      {altas ? (
        <Seccion>
          {altas.length === 0 ? (
            <EstadoVacio icono="ok" titulo="Nada por acá" texto="No hay solicitudes en este estado." />
          ) : (
            altas.map((a) => <TarjetaAlta key={a.id} alta={a} />)
          )}
        </Seccion>
      ) : null}
    </>
  );
}

function TarjetaAlta({ alta }: { alta: AltaAdmin }) {
  const { c } = useTema();
  const resolver = useResolverAlta();
  const [motivo, setMotivo] = useState('');
  const [rechazando, setRechazando] = useState(false);
  const metodo = METODOS_TITULARIDAD.find((m) => m.id === alta.metodo)?.titulo ?? alta.metodo;
  const hacer = (estado: 'documentos_recibidos' | 'verificada' | 'rechazada', extra?: string) =>
    resolver.mutate({ id: alta.id, estado, motivo: extra }, { onSuccess: () => tactil.exito(), onError: () => tactil.error() });

  return (
    <View style={{ borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficie, borderRadius: radio.lg, padding: espacio[4], gap: espacio[2] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio[2] }}>
        <Texto variante="enfasis" style={{ flex: 1 }}>
          {alta.codigo} · {alta.nombreComercial}
        </Texto>
        <Insignia texto={alta.estado === 'pendiente' ? 'Pendiente' : alta.estado === 'verificada' ? 'Verificada' : alta.estado === 'rechazada' ? 'Rechazada' : 'Con documentos'} tono={alta.estado === 'verificada' ? 'ok' : alta.estado === 'rechazada' ? 'error' : 'alerta'} />
      </View>
      <Texto variante="nota" tono="secundario">
        {alta.rubro} · {alta.barrio} · {formatRelativo(new Date(alta.creadaEn))}
      </Texto>
      <Texto variante="cuerpo">{alta.direccion}{alta.referencia ? ` (${alta.referencia})` : ''}</Texto>
      <Texto variante="nota">Horario: {alta.horarioTexto}</Texto>
      <Texto variante="nota">Titular: {alta.responsableNombre} · {metodo}</Texto>
      {pasosAlta(alta.estado).map((p) => (
        <Texto key={p.texto} variante="nota" tono={p.hecho ? 'principal' : 'terciario'}>
          {p.hecho ? '✔ ' : '○ '}
          {p.texto}
        </Texto>
      ))}
      {alta.motivoRechazo ? <Aviso tono="alerta" texto={`Motivo del rechazo: ${alta.motivoRechazo}`} /> : null}
      {resolver.isError ? <Aviso tono="error" texto={mensajeDeError(resolver.error)} /> : null}

      {alta.estado === 'pendiente' ? (
        <Boton texto="Recibimos la documentación" variante="secundario" ancho cargando={resolver.isPending} onPress={() => hacer('documentos_recibidos')} />
      ) : null}
      {alta.estado === 'pendiente' || alta.estado === 'documentos_recibidos' ? (
        rechazando ? (
          <View style={{ gap: espacio[2] }}>
            <Campo etiqueta="Motivo del rechazo" valor={motivo} onCambio={setMotivo} multilinea maxLength={300} placeholder="Ej.: el CUIT no coincide con el titular" />
            <Boton texto="Confirmar rechazo" variante="peligro" ancho deshabilitado={motivo.trim().length < 5} cargando={resolver.isPending} onPress={() => hacer('rechazada', motivo.trim())} />
            <Boton texto="Cancelar" variante="fantasma" ancho onPress={() => setRechazando(false)} />
          </View>
        ) : (
          <View style={{ gap: espacio[2] }}>
            <Boton texto="Verificar titularidad" ancho cargando={resolver.isPending} onPress={() => hacer('verificada')} />
            <Boton texto="Rechazar" variante="secundario" ancho onPress={() => setRechazando(true)} />
          </View>
        )
      ) : null}
    </View>
  );
}

function Catalogo() {
  const { data: productos, isLoading, error, refetch } = useCatalogoEditable(true);
  if (isLoading) return <EstadoCarga etiqueta="Cargando catálogo" />;
  if (error && !productos) return <EstadoError error={error} onReintentar={() => refetch()} />;
  if (!productos || productos.length === 0) return <EstadoVacio icono="tienda" titulo="Sin productos" texto="Todavía no hay productos cargados para tu local." />;
  const porLocal = productos.reduce<Record<string, ProductoAdmin[]>>((acc, p) => {
    (acc[p.localNombre] ??= []).push(p);
    return acc;
  }, {});
  return (
    <>
      {Object.entries(porLocal).map(([nombre, items]) => (
        <Seccion key={nombre} titulo={nombre}>
          {items.map((p) => (
            <TarjetaProducto key={p.itemId} producto={p} />
          ))}
        </Seccion>
      ))}
      <Texto variante="nota" tono="terciario" style={{ marginTop: espacio[4] }}>
        Cada cambio queda registrado con quién lo hizo y cuándo.
      </Texto>
    </>
  );
}

function TarjetaProducto({ producto }: { producto: ProductoAdmin }) {
  const { c } = useTema();
  const actualizar = useActualizarProducto();
  const [precio, setPrecio] = useState(String(Math.round(producto.precio / 100)));
  const [disponible, setDisponible] = useState(producto.disponible);
  const pesosNuevos = Number(precio.replace(/[^0-9]/g, ''));
  const cambio = pesos(pesosNuevos) !== producto.precio || disponible !== producto.disponible;

  return (
    <View style={{ borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficie, borderRadius: radio.lg, padding: espacio[4], gap: espacio[3] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio[2] }}>
        <Texto variante="enfasis" style={{ flex: 1 }}>
          {producto.nombre}
        </Texto>
        <Texto variante="enfasis" tabular>
          {formatPesos(producto.precio)}
        </Texto>
      </View>
      <Campo etiqueta="Precio en pesos" valor={precio} onCambio={setPrecio} teclado="number-pad" maxLength={9} ayuda="Sin puntos ni signo. Ejemplo: 18000" />
      <Segmentado
        etiqueta="Disponibilidad"
        valor={disponible ? 'si' : 'no'}
        onCambio={(v) => setDisponible(v === 'si')}
        opciones={[
          { valor: 'si', texto: 'Disponible' },
          { valor: 'no', texto: 'Agotado' },
        ]}
      />
      {actualizar.isError ? <Aviso tono="error" texto={mensajeDeError(actualizar.error)} /> : null}
      {cambio ? (
        <Boton
          texto="Guardar cambios"
          ancho
          deshabilitado={!pesosNuevos}
          cargando={actualizar.isPending}
          onPress={() => actualizar.mutate({ itemId: producto.itemId, precio: pesos(pesosNuevos), disponible }, { onSuccess: () => tactil.exito(), onError: () => tactil.error() })}
        />
      ) : null}
    </View>
  );
}

function TarjetaReclamo({ caso }: { caso: Caso }) {
  const { c } = useTema();
  const accion = useAccionCaso();
  const [devueltoPor, setDevueltoPor] = useState('');
  const monto = caso.solucion?.monto ?? montoCaso(caso);
  const hacer = (a: Parameters<typeof accion.mutate>[0]['accion']) =>
    accion.mutate({ casoId: caso.id, accion: a }, { onSuccess: () => tactil.exito(), onError: () => tactil.error() });

  return (
    <View style={{ borderWidth: 1, borderColor: caso.estado === 'abierto' ? c.sobreMarcaSuave : c.linea, backgroundColor: c.superficie, borderRadius: radio.lg, padding: espacio[4], gap: espacio[2] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio[2] }}>
        <View style={{ flex: 1 }}>
          <Texto variante="enfasis">
            {caso.id} · pedido {caso.pedidoId}
          </Texto>
          <Texto variante="nota" tono="terciario">
            {formatRelativo(new Date(caso.creadoEn))}
          </Texto>
        </View>
        <InsigniaCaso estado={caso.estado} />
      </View>
      <Texto variante="cuerpo">Falta: {caso.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(', ')}</Texto>
      <Texto variante="nota" tono="secundario">
        {caso.solicitud === 'reposicion' ? 'Pide reposición' : `Pide reintegro de ${formatPesos(monto)}`}
      </Texto>
      {caso.explicacion ? <Texto variante="nota">“{caso.explicacion}”</Texto> : null}
      {accion.isError ? <Aviso tono="error" texto={mensajeDeError(accion.error)} /> : null}

      {caso.estado === 'abierto' ? <Boton texto="Tomar el reclamo" ancho cargando={accion.isPending} onPress={() => hacer({ tipo: 'tomar' })} /> : null}
      {caso.estado === 'en_atencion' && !caso.solucion ? (
        <Boton
          texto={caso.solicitud === 'reposicion' ? 'Confirmar reposición con el local' : `Aprobar reintegro de ${formatPesos(monto)}`}
          ancho
          cargando={accion.isPending}
          onPress={() => hacer({ tipo: 'aplicar' })}
        />
      ) : null}
      {caso.estado === 'reposicion_prometida' ? (
        <Boton texto="Registrar que llegó la reposición" ancho cargando={accion.isPending} onPress={() => hacer({ tipo: 'confirmar_reposicion' })} />
      ) : null}
      {caso.estado === 'reintegro_solicitado' ? (
        <View style={{ gap: espacio[2] }}>
          <Campo etiqueta="¿Quién le devolvió el dinero?" valor={devueltoPor} onCambio={setDevueltoPor} placeholder="Ej.: encargado del local" maxLength={80} />
          <Boton
            texto={`Registrar devolución de ${formatPesos(monto)}`}
            ancho
            deshabilitado={devueltoPor.trim().length < 2}
            cargando={accion.isPending}
            onPress={() => hacer({ tipo: 'registrar_reintegro', devueltoPor: devueltoPor.trim() })}
          />
        </View>
      ) : null}
    </View>
  );
}


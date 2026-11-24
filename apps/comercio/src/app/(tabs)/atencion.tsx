import React, { useState } from 'react';
import { View } from 'react-native';
import { Pantalla, Encabezado, Seccion } from '@tuki/core/src/ui/Estructura';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaCaso, montoCaso } from '@tuki/core/src/ui/pedidos';
import { tactil } from '@tuki/core/src/ui/tactil';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useAccionCaso, useCasosAtencion } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import type { Caso } from '@tuki/core/src/domain/types';
import { useLocal } from '../../comercio/contexto';

export default function Atencion() {
  const { estado } = useSesion();
  const { roles } = useLocal();
  const operador = !!roles?.operador;
  const { data: casos, isLoading, error, refetch, isRefetching } = useCasosAtencion(operador);
  const abiertos = (casos ?? []).filter((c) => c.estado !== 'resuelto').sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));

  return (
    <Pantalla conTabs refrescando={isRefetching} onRefrescar={() => refetch()}>
      <Encabezado titulo="Atención" bajada="Reclamos de todos los locales, del más viejo al más nuevo." />
      {estado.tipo !== 'lista' ? <BloqueoSesion que="los reclamos" /> : null}
      {estado.tipo === 'lista' && !operador ? (
        <EstadoVacio icono="llave" titulo="Solo para Atención Tuki" texto="Esta sección aparece cuando tu cuenta está vinculada como operador." />
      ) : null}
      {operador && isLoading ? <EstadoCarga /> : null}
      {error && !casos ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}
      {operador && casos ? (
        <Seccion titulo={abiertos.length ? `Para resolver · ${abiertos.length}` : 'Para resolver'}>
          {abiertos.length === 0 ? (
            <EstadoVacio icono="ok" titulo="Todo resuelto" texto="No hay reclamos abiertos." />
          ) : (
            abiertos.map((c) => <TarjetaAtencion key={c.id} caso={c} />)
          )}
        </Seccion>
      ) : null}
    </Pantalla>
  );
}

function TarjetaAtencion({ caso }: { caso: Caso }) {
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

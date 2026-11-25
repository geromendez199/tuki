import React from 'react';
import { View } from 'react-native';
import { Pantalla, Encabezado, Seccion } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { InsigniaCaso, montoCaso } from '@tuki/core/src/ui/pedidos';
import { tactil } from '@tuki/core/src/ui/tactil';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useAccionCaso, useCasosLocal } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import type { Caso } from '@tuki/core/src/domain/types';
import { SelectorLocal, useLocal } from '../../../comercio/contexto';

export default function Reclamos() {
  const { estado } = useSesion();
  const { localId, localNombre, cargandoRoles } = useLocal();
  const { data: casos, isLoading, error, refetch, isRefetching } = useCasosLocal(localId);
  const abiertos = (casos ?? []).filter((c) => c.estado !== 'resuelto');
  const resueltos = (casos ?? []).filter((c) => c.estado === 'resuelto');

  return (
    <Pantalla conTabs refrescando={isRefetching} onRefrescar={() => refetch()}>
      <Encabezado titulo="Reclamos" bajada={localNombre ?? undefined} />
      <SelectorLocal />
      {estado.tipo !== 'lista' ? <BloqueoSesion que="los reclamos del local" /> : null}
      {estado.tipo === 'lista' && (cargandoRoles || (localId && isLoading)) ? <EstadoCarga /> : null}
      {estado.tipo === 'lista' && !cargandoRoles && !localId ? (
        <EstadoVacio icono="llave" titulo="Sin local vinculado" texto="Vinculá tu local desde Cuenta para ver sus reclamos." />
      ) : null}
      {error && !casos ? <EstadoError error={error} onReintentar={() => refetch()} /> : null}

      {localId && casos ? (
        <>
          <Seccion titulo="Abiertos">
            {abiertos.length === 0 ? (
              <EstadoVacio icono="ok" titulo="Sin reclamos abiertos" texto="Si un vecino reporta un faltante en un pedido tuyo, lo ves acá." />
            ) : (
              abiertos.map((c) => <TarjetaReclamo key={c.id} caso={c} />)
            )}
          </Seccion>
          {resueltos.length > 0 ? (
            <Seccion titulo="Resueltos">
              {resueltos.slice(0, 10).map((c) => (
                <Texto key={c.id} variante="nota" tono="secundario">
                  {c.id} · pedido {c.pedidoId} · {formatRelativo(new Date(c.creadoEn))}
                </Texto>
              ))}
            </Seccion>
          ) : null}
        </>
      ) : null}
    </Pantalla>
  );
}

function TarjetaReclamo({ caso }: { caso: Caso }) {
  const { c } = useTema();
  const accion = useAccionCaso();
  const monto = caso.solucion?.monto ?? montoCaso(caso);
  return (
    <View style={{ borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficie, borderRadius: radio.lg, padding: espacio[4], gap: espacio[2] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio[2] }}>
        <Texto variante="enfasis">Pedido {caso.pedidoId}</Texto>
        <InsigniaCaso estado={caso.estado} />
      </View>
      <Texto variante="cuerpo">Falta: {caso.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(', ')}</Texto>
      <Texto variante="nota" tono="secundario">
        {caso.solicitud === 'reposicion' ? 'Pide que se lo manden' : `Pide el reintegro de ${formatPesos(monto)} en efectivo`}
        {caso.operador ? ` · lo atiende ${caso.operador.nombre}` : ' · todavía sin atender'}
      </Texto>
      {caso.explicacion ? <Texto variante="nota">“{caso.explicacion}”</Texto> : null}
      {accion.isError ? <Aviso tono="error" texto={mensajeDeError(accion.error)} /> : null}
      {caso.estado === 'reposicion_prometida' ? (
        <Boton
          texto="Ya mandamos lo que faltaba"
          icono="check"
          ancho
          cargando={accion.isPending}
          onPress={() => accion.mutate({ casoId: caso.id, accion: { tipo: 'confirmar_reposicion' } }, { onSuccess: () => tactil.exito() })}
        />
      ) : caso.estado === 'reintegro_solicitado' ? (
        <Aviso tono="alerta" texto={`Atención aprobó devolver ${formatPesos(monto)} en efectivo. Avisale a Atención cuando se lo entreguen.`} />
      ) : null}
    </View>
  );
}

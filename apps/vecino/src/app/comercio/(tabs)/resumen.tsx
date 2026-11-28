// Resumen del local: ventas y pedidos por período, qué atender ahora y pedidos por hora de hoy.
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Segmentado } from '@tuki/core/src/ui/Controles';
import { Barras } from '@tuki/core/src/ui/Barras';
import { BloqueoSesion } from '@tuki/core/src/ui/ConSesion';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useCatalogo, useComercioCalificaciones, useComercioResumen } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { aPesosEnteros, frasesAlertas, rangoPreset, textoDemora, type MetricasLocal } from '@tuki/core/src/domain/comercio';
import { ETIQUETA_ESTRELLAS, textoPromedio } from '@tuki/core/src/domain/calificaciones';
import { formatRelativo } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import { puedeGestionar } from '@tuki/core/src/domain/equipo';
import { Cifra } from '../../../comercio/Cifra';
import { SelectorLocal, useLocal } from '../../../comercio/contexto';

type Ventana = 'hoy' | 'ayer' | 'siete' | 'treinta';
const VENTANAS: { valor: Ventana; texto: string }[] = [{ valor: 'hoy', texto: 'Hoy' }, { valor: 'ayer', texto: 'Ayer' }, { valor: 'siete', texto: '7 días' }, { valor: 'treinta', texto: '30 días' }];
// Contra qué se compara cada ventana: hoy con ayer; ayer con hoy no tiene sentido, por eso queda sin comparación.
const COMPARA: Partial<Record<Ventana, 'ayer'>> = { hoy: 'ayer' };

export default function Resumen() {
  const router = useRouter();
  const { estado } = useSesion();
  const { roles, cargandoRoles, localId, localNombre } = useLocal();
  const gestiona = puedeGestionar(roles, localId);
  // Turnos solo para negocios que reservan por Tuki (los que acuerdan por WhatsApp no los tienen).
  const tomaTurnos = useCatalogo().data?.find((l) => l.id === localId)?.reservaTurnos !== false;
  const q = useComercioResumen(localId);
  const [ventana, setVentana] = useState<Ventana>('hoy');
  const rango30 = rangoPreset('30');
  const cal = useComercioCalificaciones(localId, rango30.desde, rango30.hasta).data;
  const r = q.data;
  const m: MetricasLocal | undefined = r?.[ventana];
  const base: MetricasLocal | undefined = r && COMPARA[ventana] ? r[COMPARA[ventana]!] : undefined;
  const alertas = r ? frasesAlertas(r.alertas) : [];

  return (
    <Pantalla conTabs refrescando={q.isRefetching} onRefrescar={() => q.refetch()}>
      <Encabezado titulo="Resumen" bajada={localNombre ?? 'Tuki Comercio'} />
      <SelectorLocal />

      {estado.tipo !== 'lista' ? <BloqueoSesion que="el resumen del local" /> : null}
      {estado.tipo === 'lista' && (cargandoRoles || (localId && q.isLoading)) ? <EstadoCarga etiqueta="Cargando el resumen" /> : null}
      {estado.tipo === 'lista' && !cargandoRoles && !localId ? <EstadoVacio icono="tienda" titulo="Sin local vinculado" texto="Vinculá tu local desde Cuenta para ver sus números." /> : null}
      {q.error && !r ? <EstadoError error={q.error} onReintentar={() => q.refetch()} /> : null}

      {r && m ? (
        <>
          {alertas.length > 0 ? (
            <Seccion titulo="Para atender ahora">
              <View style={{ gap: espacio[2] }}>
                {alertas.map((a) => <Aviso key={a.texto} tono={a.tono} texto={a.texto} />)}
              </View>
            </Seccion>
          ) : null}

          <Seccion titulo="Cómo viene">
            <Segmentado etiqueta="Período" opciones={VENTANAS} valor={ventana} onCambio={setVentana} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[5], paddingTop: espacio[3] }}>
              <Cifra titulo="Pedidos" valor={String(m.pedidos)} actual={m.pedidos} anterior={base?.pedidos} contra="ayer" />
              <Cifra titulo="Ventas" valor={formatPesos(m.ventas_centavos)} actual={m.ventas_centavos} anterior={base?.ventas_centavos} contra="ayer" nota="Productos, sin envío ni propina" />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[5], paddingTop: espacio[3] }}>
              <Cifra titulo="Ticket promedio" valor={formatPesos(aPesosEnteros(m.ticket_centavos))} />
              <Cifra titulo="Cancelados" valor={String(m.cancelados)} />
            </View>
            <Texto variante="nota" tono="terciario">Demora media de entrega o retiro: {textoDemora(m.demora_media_min)}. Los cancelados no cuentan en pedidos ni ventas.</Texto>
          </Seccion>

          {ventana === 'hoy' ? (
            <Seccion titulo="Pedidos por hora, hoy">
              {r.por_hora_hoy.every((n) => n === 0) ? (
                <Texto variante="cuerpo" tono="secundario">Todavía no entró ningún pedido hoy.</Texto>
              ) : (
                <Barras
                  valores={r.por_hora_hoy}
                  etiquetas={[{ indice: 0, texto: '0 h' }, { indice: 6, texto: '6 h' }, { indice: 12, texto: '12 h' }, { indice: 18, texto: '18 h' }]}
                  descripcion={`Pedidos por hora de hoy. ${r.por_hora_hoy.map((n, h) => (n > 0 ? `${h} h: ${n}` : null)).filter(Boolean).join(', ')}.`}
                />
              )}
            </Seccion>
          ) : null}

          {cal ? (
            <Seccion titulo="Calificaciones, 30 días">
              {cal.cantidad === 0 ? (
                <Texto variante="cuerpo" tono="secundario">Todavía no hay calificaciones.</Texto>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[5] }}>
                    <Cifra titulo="Promedio" valor={textoPromedio(cal.promedio)} />
                    <Cifra titulo="Calificaciones" valor={String(cal.cantidad)} nota={cal.una_estrella > 0 ? `${cal.una_estrella} con 1 estrella` : undefined} />
                  </View>
                  {cal.recientes.length > 0 ? (
                    <Grupo>
                      {cal.recientes.map((x) => (
                        <Fila key={x.pedido} titulo={`${x.estrellas} de 5 · ${ETIQUETA_ESTRELLAS[x.estrellas]}`} detalle={`${x.pedido} · ${formatRelativo(new Date(x.fecha))}${x.comentario ? ` · ${x.comentario}` : ''}`} />
                      ))}
                    </Grupo>
                  ) : null}
                  <Texto variante="nota" tono="terciario">Se muestran las de 3 estrellas o menos, sin el nombre del cliente.</Texto>
                </>
              )}
            </Seccion>
          ) : null}

          <Seccion titulo="Más detalle">
            <Grupo>
              <Fila icono="reloj" titulo={gestiona ? 'Horarios y pausa' : 'Pausar pedidos'} detalle={gestiona ? 'Cambiá tu horario o pausá los pedidos un rato' : 'Cortá los pedidos un rato si estás desbordado'} onPress={() => router.push('/comercio/horarios')} />
              {gestiona ? <Fila icono="billetera" titulo="Finanzas" detalle="Saldo, comisión, liquidaciones y planilla" onPress={() => router.push('/comercio/finanzas')} /> : null}
              <Fila icono="persona" titulo="Equipo" detalle={gestiona ? 'Quiénes atienden el local y dar acceso a alguien' : 'Tu rol en el local'} onPress={() => router.push('/comercio/equipo')} />
              {tomaTurnos ? <Fila icono="persona" titulo="Turnos" detalle="Reservas de tus servicios, con nombre y celular del cliente" onPress={() => router.push('/comercio/turnos')} /> : null}
              <Fila icono="actividad" titulo="Historial de pedidos" detalle="Buscá por número y filtrá por fecha y estado" onPress={() => router.push('/comercio/historial')} />
              <Fila icono="tarifa" titulo="Reportes" detalle="Ventas, pedidos y ticket promedio contra el período anterior" onPress={() => router.push('/comercio/reportes')} />
            </Grupo>
          </Seccion>
        </>
      ) : null}
    </Pantalla>
  );
}

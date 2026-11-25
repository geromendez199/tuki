import { Pressable, View } from 'react-native';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Icon } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { useResumenAdmin, useSemanaAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import { Metrica } from './Metrica';
import { Panel } from './Panel';
import { GraficoVentas } from './Grafico';
import { useRouter } from 'expo-router';

export function Resumen() {
  const { c } = useTema();
  const router = useRouter();
  const onIr = (ruta: string) => router.push(ruta as never);
  const r = useResumenAdmin(true);
  const semana = useSemanaAdmin(true);
  if (r.isLoading) return <EstadoCarga etiqueta="Cargando el resumen" />;
  if (r.error) return <Aviso tono="error" texto={mensajeDeError(r.error)} />;
  const d = r.data!;
  const hoy = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  const candidatos: { texto: string; n: number; ir: string }[] = [
    { texto: 'Envíos sin repartidor', n: d.pedidos_sin_repartidor, ir: '/admin/pedidos' },
    { texto: 'Reclamos abiertos', n: d.reclamos_abiertos, ir: '/admin/support' },
    { texto: 'Altas de comercio por revisar', n: d.altas_pendientes, ir: '/admin/altas' },
    { texto: 'Solicitudes de repartidor', n: d.repartidores_pendientes, ir: '/admin/riders' },
  ];
  const pendientes = candidatos.filter((p) => p.n > 0);
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario" style={{ textTransform: 'capitalize' }}>{hoy} · se actualiza cada minuto</Texto>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[3] }}>
        <Metrica titulo="Pedidos hoy" valor={String(d.pedidos_hoy)} />
        <Metrica titulo="Ventas hoy" valor={formatPesos(d.ventas_hoy_centavos)} detalle="Sin cancelados, en efectivo" />
        <Metrica titulo="En curso ahora" valor={String(d.pedidos_activos)} />
        <Metrica titulo="Repartidores disponibles" valor={String(d.repartidores_disponibles)} />
        <Metrica titulo="Comercios activos" valor={String(d.locales)} detalle={d.locales_prueba ? `+ ${d.locales_prueba} de prueba` : undefined} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[3], alignItems: 'flex-start' }}>
        <Panel titulo="Requiere atención" bajada={pendientes.length ? 'Tocá un tema para resolverlo.' : undefined} ancho={300}>
          {pendientes.length === 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2] }}>
              <Icon name="ok" size={20} color={c.ok} />
              <Texto variante="cuerpo">Todo al día. No hay nada pendiente.</Texto>
            </View>
          ) : (
            pendientes.map((p) => (
              <Pressable key={p.texto} onPress={() => onIr(p.ir)} accessibilityRole="button" accessibilityLabel={`${p.texto}: ${p.n}. Abrir`} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: TOQUE_MIN, paddingHorizontal: espacio[3], borderRadius: radio.md, backgroundColor: c.alertaSuave }, pressed && { opacity: 0.85 }]}>
                <Texto variante="titulo" tabular>{p.n}</Texto>
                <Texto variante="etiqueta" style={{ flex: 1 }}>{p.texto}</Texto>
                <Icon name="flecha" size={18} color={c.texto2} />
              </Pressable>
            ))
          )}
        </Panel>

        <Panel titulo="Ventas de los últimos 7 días" bajada="Total del día en pesos y cantidad de pedidos debajo." ancho={460}>
          {semana.isLoading ? <EstadoCarga filas={1} etiqueta="Cargando el gráfico" /> : null}
          {semana.error ? <Aviso tono="error" texto={mensajeDeError(semana.error)} /> : null}
          {semana.data ? <GraficoVentas dias={semana.data.dias} /> : null}
        </Panel>
      </View>

      <Panel titulo="Comercios con más ventas" bajada="Últimos 7 días, sin pedidos cancelados." ancho={420}>
        {semana.data && semana.data.top.length === 0 ? <Texto variante="nota" tono="secundario">Todavía no hay ventas en la semana.</Texto> : null}
        {(semana.data?.top ?? []).map((t, i) => (
          <View key={t.local} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: 40 }}>
            <Texto variante="etiqueta" tono="terciario" tabular style={{ width: 20 }}>{i + 1}</Texto>
            <Texto variante="cuerpo" style={{ flex: 1 }} numberOfLines={1}>{t.local}</Texto>
            <Texto variante="nota" tono="secundario" tabular>{t.pedidos} {t.pedidos === 1 ? 'pedido' : 'pedidos'}</Texto>
            <Texto variante="enfasis" tabular>{formatPesos(t.ventas_centavos)}</Texto>
          </View>
        ))}
      </Panel>
    </View>
  );
}

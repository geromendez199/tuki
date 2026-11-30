// Motor de despacho: parámetros versionados. Hoy solo el tope de entregas simultáneas tiene efecto; los demás quedan guardados.
import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useDespacho, useGuardarDespacho, usePermisosAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { LIMITES_DESPACHO, validarDespacho, type Despacho as DespachoT } from '@tuki/core/src/domain/plataforma';
import { Bloque, Panel } from '../Panel';

const CAMPOS_MOTOR = ['initial_radius_m', 'radius_step_m', 'radius_expand_every_s', 'max_radius_m', 'offer_timeout_s', 'batching_max_orders', 'batching_max_detour_m', 'rejection_penalty_score', 'rejection_cooldown_s'];

export function Despacho() {
  const q = useDespacho(true);
  if (q.isLoading) return <EstadoCarga etiqueta="Cargando el despacho" />;
  if (q.error) return <Aviso tono="error" texto={mensajeDeError(q.error)} />;
  const d = q.data!;
  return (
    <View style={{ gap: espacio[4] }}>
      <Form key={d.activa?.version ?? 0} activa={d.activa} />
      <Bloque>
        <Panel titulo="Versiones" bajada="Cada guardado crea una versión nueva y la activa. Las anteriores quedan acá." ancho={700}>
          {d.historial.map((h) => (
            <View key={h.version} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3] }}>
              <Texto variante="enfasis" tabular style={{ width: 60 }}>v{h.version}</Texto>
              <Texto variante="nota" tono="secundario" style={{ flex: 1 }}>{new Date(h.creada).toLocaleString('es-AR')}</Texto>
              {h.activa ? <Insignia texto="Activa" tono="ok" /> : null}
            </View>
          ))}
        </Panel>
      </Bloque>
    </View>
  );
}

function Form({ activa }: { activa: DespachoT | null }) {
  const guardar = useGuardarDespacho();
  const puede = tienePermiso(usePermisosAdmin().data, 'dispatch.manage');
  const inicial = (k: string) => String((activa as unknown as Record<string, unknown> | null)?.[k] ?? '');
  const [f, setF] = useState<Record<string, string>>(() => Object.fromEntries(Object.keys(LIMITES_DESPACHO).map((k) => [k, inicial(k)])));
  const [agrupar, setAgrupar] = useState(activa?.batching_enabled ?? false);
  const [intentado, setIntentado] = useState(false);
  const errores = validarDespacho(f);
  const err = (k: string) => (intentado ? errores[k] ?? null : null);
  const campo = (k: string) => <Campo key={k} etiqueta={LIMITES_DESPACHO[k].texto} valor={f[k]} onCambio={(v) => setF({ ...f, [k]: v })} teclado="decimal-pad" error={err(k)} />;
  const enviar = () => {
    setIntentado(true);
    if (Object.keys(errores).length > 0) return;
    const n = (k: string) => Number(f[k].replace(',', '.'));
    guardar.mutate({ ...Object.fromEntries(Object.keys(LIMITES_DESPACHO).map((k) => [k, n(k)])), batching_enabled: agrupar });
  };
  return (
    <>
      <Bloque>
        <Panel titulo="Con efecto hoy" bajada="Los repartidores toman entregas y Atención las reasigna a mano: no hay un motor automático de ofertas." ancho={700}>
          <Grilla>{campo('max_concurrent_per_rider')}</Grilla>
          <Texto variante="nota" tono="secundario">Es el máximo de entregas en curso que puede tener un repartidor al tomar una o al reasignársela Atención. Rige desde que guardás.</Texto>
        </Panel>
      </Bloque>
      <Bloque>
        <Panel titulo="Para el motor automático (todavía sin efecto)" bajada="Quedan guardados y versionados para cuando exista la asignación automática. Hoy no cambian nada." ancho={700}>
          <Grilla>{CAMPOS_MOTOR.map(campo)}</Grilla>
          <Segmentado etiquetaVisible etiqueta="Agrupar varios pedidos por repartidor" valor={agrupar ? 'si' : 'no'} onCambio={(v) => setAgrupar(v === 'si')} opciones={[{ valor: 'no', texto: 'No agrupar' }, { valor: 'si', texto: 'Agrupar' }]} />
          {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
          {guardar.isSuccess ? <Aviso tono="ok" texto="Guardado como una versión nueva." /> : null}
          {puede ? <Boton texto="Guardar como versión nueva" cargando={guardar.isPending} onPress={enviar} /> : <Aviso tono="info" texto="Tu rol puede ver estos parámetros pero no cambiarlos." />}
        </Panel>
      </Bloque>
    </>
  );
}

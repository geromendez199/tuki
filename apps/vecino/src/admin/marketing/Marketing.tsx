// Marketing: cupones con presupuesto máximo y cofinanciación entre Tuki y el comercio.
// El servidor calcula y valida el descuento al confirmar cada pedido; acá solo se definen las reglas.
import { useState } from 'react';
import { View } from 'react-native';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Insignia } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useEstadoPromo, usePromos } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { fechaCorta, pesosAR } from '@tuki/core/src/domain/finanzas';
import { describirCuando, describirPromo, estadoVisible, type Promo } from '@tuki/core/src/domain/marketing';
import { Bloque, Panel } from '../Panel';
import { TablaDatos, type Columna } from '../ui/TablaDatos';
import { EditorPromo } from './EditorPromo';
import { Publicidad } from './Publicidad';
import { Segmentado } from '@tuki/core/src/ui/Controles';

const tonoEstado = (e: string) => (e === 'Vigente' ? 'ok' : e === 'Programada' || e === 'Borrador' || e === 'Pausada' ? 'neutro' : 'alerta') as 'ok' | 'neutro' | 'alerta';

export function Marketing() {
  const [vista, setVista] = useState<'cupones' | 'publicidad'>('cupones');
  return (
    <View style={{ gap: espacio[4] }}>
      <Segmentado etiqueta="Sección de marketing" valor={vista} onCambio={setVista} opciones={[{ valor: 'cupones', texto: 'Cupones' }, { valor: 'publicidad', texto: 'Publicidad' }]} />
      {vista === 'cupones' ? <Cupones /> : <Publicidad />}
    </View>
  );
}

function Cupones() {
  const q = usePromos(true);
  const estado = useEstadoPromo();
  const [editando, setEditando] = useState<Promo | 'nueva' | null>(null);
  const fecha = (iso: string) => fechaCorta(new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }));
  const columnas: Columna<Promo>[] = [
    { id: 'c', titulo: 'Promoción', peso: 2, valor: (p) => p.codigo, celda: (p) => <View><Texto variante="enfasis" numberOfLines={1}>{p.codigo}</Texto><Texto variante="nota" tono="secundario" numberOfLines={1}>{p.nombre}</Texto></View> },
    { id: 'd', titulo: 'Descuento', peso: 2, celda: (p) => <View><Texto variante="cuerpo">{describirPromo(p)}</Texto><Texto variante="nota" tono="secundario">{p.minimo > 0 ? `Compra mínima ${pesosAR(p.minimo)}` : 'Sin mínimo'}{p.solo_nuevos ? ' · primer pedido' : ''}{describirCuando(p) ? ` · ${describirCuando(p)}` : ''}{p.comercios.length ? ` · ${p.comercios.length} comercio(s)` : ' · todos los comercios'}</Texto></View> },
    { id: 'v', titulo: 'Vigencia', peso: 1.2, valor: (p) => p.desde, celda: (p) => <Texto variante="cuerpo">{fecha(p.desde)} al {fecha(p.hasta)}</Texto> },
    { id: 'p', titulo: 'Presupuesto', peso: 1.7, alinear: 'der', valor: (p) => p.gastado, celda: (p) => <View style={{ alignItems: 'flex-end' }}><Texto variante="enfasis" tabular>{pesosAR(p.gastado)} de {pesosAR(p.tope)}</Texto><Texto variante="nota" tono="secundario">{p.usos} {p.usos === 1 ? 'uso' : 'usos'} · Tuki paga {p.parte_tuki} %</Texto></View> },
    { id: 'e', titulo: 'Estado', peso: 1.4, celda: (p) => { const e = estadoVisible(p); return <Insignia texto={e} tono={tonoEstado(e)} />; } },
    {
      id: 'a', titulo: 'Acción', peso: 2, alinear: 'der',
      celda: (p) => (
        <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Boton texto="Editar" variante="fantasma" onPress={() => setEditando(p)} />
          {p.estado === 'draft' || p.estado === 'paused' ? <Boton texto="Activar" variante="secundario" cargando={estado.isPending} onPress={() => estado.mutate({ id: p.id, estado: 'active' })} /> : null}
          {p.estado === 'active' || p.estado === 'exhausted' ? <Boton texto="Pausar" variante="secundario" cargando={estado.isPending} onPress={() => estado.mutate({ id: p.id, estado: 'paused' })} /> : null}
        </View>
      ),
    },
  ];
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario">Cada cupón tiene un presupuesto máximo: al llegar al tope se apaga solo. El descuento se reparte entre Tuki y el comercio y queda asentado en el libro mayor de cada pedido.</Texto>
      <View style={{ flexDirection: 'row' }}>
        {editando === null ? <Boton texto="Nueva promoción" icono="mas" onPress={() => setEditando('nueva')} /> : null}
      </View>
      {estado.isError ? <Aviso tono="error" texto={mensajeDeError(estado.error)} /> : null}
      {editando !== null ? <EditorPromo key={editando === 'nueva' ? 'nueva' : editando.id} promo={editando === 'nueva' ? null : editando} onCerrar={() => setEditando(null)} /> : null}
      <Bloque>
        <Panel titulo="Promociones" ancho={700}>
          <TablaDatos etiqueta="Promociones" columnas={columnas} filas={q.data} clave={(p) => p.id} cargando={q.isLoading} error={q.error ? mensajeDeError(q.error) : null}
            vacio={{ icono: 'tarifa', titulo: 'Todavía no hay promociones', texto: 'Armá la primera con "Nueva promoción".' }} />
        </Panel>
      </Bloque>
    </View>
  );
}

import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo, Chip, GrupoChips, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminLocales, useGuardarPromo } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { fechaAR, periodoDe } from '@tuki/core/src/domain/finanzas';
import { describirPromo, ETIQUETA_TIPO, NOMBRE_DIA, parteComercio, validarPromo, type DatosPromo, type Promo, type TipoPromo } from '@tuki/core/src/domain/marketing';
import { Bloque, Panel } from '../Panel';

const dia = (iso: string) => fechaAR(new Date(iso));

function inicial(p: Promo | null): DatosPromo {
  if (!p) {
    return { codigo: '', nombre: '', tipo: 'percent', valor: '', minimo: '0', solo_nuevos: false, limite_usuario: '1', desde: periodoDe('hoy').hasta, hasta: dia(new Date(Date.now() + 30 * 86_400_000).toISOString()), parte_tuki: '100', tope: '', comercios: [], dias: [], hora_desde: '', hora_hasta: '', visible: false };
  }
  return { codigo: p.codigo, nombre: p.nombre, tipo: p.tipo, valor: String(p.valor), minimo: String(p.minimo), solo_nuevos: p.solo_nuevos, limite_usuario: String(p.limite_usuario), desde: dia(p.desde), hasta: dia(p.hasta), parte_tuki: String(p.parte_tuki), tope: String(p.tope), comercios: p.comercios.map((c) => c.id), dias: p.dias ?? [], hora_desde: p.hora_desde ?? '', hora_hasta: p.hora_hasta ?? '', visible: !!p.visible };
}

export function EditorPromo({ promo, onCerrar }: { promo: Promo | null; onCerrar: () => void }) {
  const guardar = useGuardarPromo();
  const [d, setD] = useState<DatosPromo>(() => inicial(promo));
  const [nombres, setNombres] = useState<Record<string, string>>(() => Object.fromEntries((promo?.comercios ?? []).map((c) => [c.id, c.nombre])));
  const [intentado, setIntentado] = useState(false);
  // Con usos o ya activa, solo se cambian el nombre, la fecha de fin y el presupuesto (lo demás ya está en juego).
  const parcial = !!promo && (promo.estado === 'active' || promo.estado === 'exhausted' || promo.usos > 0);
  const errores = validarPromo(d);
  const hay = Object.keys(errores).length > 0;
  const err = (k: keyof DatosPromo) => (intentado ? errores[k] ?? null : null);
  const set = (p: Partial<DatosPromo>) => setD((x) => ({ ...x, ...p }));
  const enviar = () => {
    setIntentado(true);
    if (hay) return;
    const n = (t: string) => Number(t.replace(',', '.'));
    guardar.mutate(
      { id: promo?.id ?? null, datos: { codigo: d.codigo.trim().toUpperCase(), nombre: d.nombre.trim(), tipo: d.tipo, valor: d.tipo === 'free_delivery' ? 0 : n(d.valor), minimo: n(d.minimo || '0'), solo_nuevos: d.solo_nuevos, limite_usuario: n(d.limite_usuario),
        desde: `${d.desde}T00:00:00-03:00`, hasta: `${d.hasta}T23:59:59-03:00`, parte_tuki: n(d.parte_tuki), tope: n(d.tope), comercios: d.comercios, dias: d.dias.length > 0 && d.dias.length < 7 ? d.dias : null, hora_desde: d.hora_desde.trim() || null, hora_hasta: d.hora_hasta.trim() || null, visible: !!d.visible } },
      { onSuccess: onCerrar },
    );
  };
  return (
    <Bloque>
      <Panel titulo={promo ? `Editar ${promo.codigo}` : 'Nueva promoción'} bajada={parcial ? 'Ya está en uso: solo se pueden cambiar el nombre, la fecha de fin y el presupuesto.' : 'Queda en borrador hasta que la actives.'} ancho={760}>
        <Grilla>
          <Campo etiqueta="Nombre (lo ve el cliente)" valor={d.nombre} onCambio={(v) => set({ nombre: v })} maxLength={80} error={err('nombre')} />
          {parcial ? <View style={{ gap: espacio[1] }}><Texto variante="etiqueta">Código</Texto><Texto variante="cuerpo">{d.codigo}</Texto></View> : <Campo etiqueta="Código" valor={d.codigo} onCambio={(v) => set({ codigo: v.toUpperCase() })} autoCapitalize="characters" maxLength={24} error={err('codigo')} />}
        </Grilla>
        {parcial ? (
          <Texto variante="nota" tono="secundario">{promo ? describirPromo(promo) : ''} · compra mínima ${d.minimo} · límite {d.limite_usuario} por persona · Tuki paga {d.parte_tuki} % y el comercio {parteComercio(Number(d.parte_tuki))} %.</Texto>
        ) : (
          <View style={{ gap: espacio[3] }}>
            <GrupoChips etiqueta="Tipo de cupón">
              {(Object.keys(ETIQUETA_TIPO) as TipoPromo[]).map((t) => <Chip key={t} texto={ETIQUETA_TIPO[t]} seleccionado={d.tipo === t} onPress={() => set({ tipo: t })} />)}
            </GrupoChips>
            <Grilla>
              {d.tipo !== 'free_delivery' ? <Campo etiqueta={d.tipo === 'percent' ? 'Porcentaje de descuento' : 'Monto del descuento ($)'} valor={d.valor} onCambio={(v) => set({ valor: v })} teclado="decimal-pad" error={err('valor')} /> : <View />}
              <Campo etiqueta="Compra mínima ($)" valor={d.minimo} onCambio={(v) => set({ minimo: v })} teclado="decimal-pad" error={err('minimo')} />
              <Campo etiqueta="Veces que puede usarlo cada persona" valor={d.limite_usuario} onCambio={(v) => set({ limite_usuario: v })} teclado="number-pad" error={err('limite_usuario')} />
              <Campo etiqueta="Tuki paga (%) — el comercio paga el resto" valor={d.parte_tuki} onCambio={(v) => set({ parte_tuki: v })} teclado="decimal-pad" error={err('parte_tuki')} />
            </Grilla>
            <Segmentado etiquetaVisible etiqueta="A quién le vale" valor={d.solo_nuevos ? 'nuevos' : 'todos'} onCambio={(v) => set({ solo_nuevos: v === 'nuevos' })} opciones={[{ valor: 'todos', texto: 'Cualquier cliente' }, { valor: 'nuevos', texto: 'Solo primer pedido' }]} />
            <Segmentado etiquetaVisible etiqueta="Dónde se ve" valor={d.visible ? 'si' : 'no'} onCambio={(v) => set({ visible: v === 'si' })} opciones={[{ valor: 'no', texto: 'Solo con el código' }, { valor: 'si', texto: 'En Mis cupones' }]} />
            <GrupoChips etiqueta="Días en que vale (ninguno = todos)">
              {NOMBRE_DIA.map((n, i) => <Chip key={n} texto={n} seleccionado={d.dias.includes(i)} onPress={() => set({ dias: d.dias.includes(i) ? d.dias.filter((x) => x !== i) : [...d.dias, i] })} />)}
            </GrupoChips>
            <Grilla>
              <Campo etiqueta="Desde las (HH:MM, hora de Argentina)" valor={d.hora_desde} onCambio={(v) => set({ hora_desde: v })} maxLength={5} placeholder="18:00" error={err('hora_desde')} />
              <Campo etiqueta="Hasta las (HH:MM)" valor={d.hora_hasta} onCambio={(v) => set({ hora_hasta: v })} maxLength={5} placeholder="21:00" error={err('hora_hasta')} />
            </Grilla>
            <SelectorComercios elegidos={d.comercios} nombres={nombres} onCambio={(ids, nom) => { set({ comercios: ids }); setNombres(nom); }} />
          </View>
        )}
        <Grilla>
          {parcial ? <View /> : <Campo etiqueta="Desde (AAAA-MM-DD)" valor={d.desde} onCambio={(v) => set({ desde: v })} maxLength={10} error={err('desde')} />}
          <Campo etiqueta="Hasta (AAAA-MM-DD)" valor={d.hasta} onCambio={(v) => set({ hasta: v })} maxLength={10} error={err('hasta')} />
          <Campo etiqueta="Presupuesto máximo ($): al llegar se apaga solo" valor={d.tope} onCambio={(v) => set({ tope: v })} teclado="decimal-pad" error={err('tope')} />
        </Grilla>
        {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
        <View style={{ flexDirection: 'row', gap: espacio[2] }}>
          <Boton texto={promo ? 'Guardar cambios' : 'Crear borrador'} cargando={guardar.isPending} onPress={enviar} />
          <Boton texto="Cancelar" variante="fantasma" onPress={onCerrar} />
        </View>
      </Panel>
    </Bloque>
  );
}

function SelectorComercios({ elegidos, nombres, onCambio }: { elegidos: string[]; nombres: Record<string, string>; onCambio: (ids: string[], nombres: Record<string, string>) => void }) {
  const [texto, setTexto] = useState('');
  const q = useAdminLocales(texto.trim(), 0, texto.trim().length >= 2);
  const resultados = (q.data ?? []).filter((l) => !elegidos.includes(l.id)).slice(0, 6);
  return (
    <View style={{ gap: espacio[2] }}>
      <Campo etiqueta="Comercios donde vale (vacío = todos)" valor={texto} onCambio={setTexto} placeholder="Buscá un comercio para agregarlo" autoCapitalize="none" />
      {resultados.length > 0 ? (
        <GrupoChips etiqueta="Resultados de la búsqueda">
          {resultados.map((l) => <Chip key={l.id} texto={`Agregar ${l.nombre}`} seleccionado={false} onPress={() => { onCambio([...elegidos, l.id], { ...nombres, [l.id]: l.nombre }); setTexto(''); }} />)}
        </GrupoChips>
      ) : null}
      {elegidos.length > 0 ? (
        <GrupoChips etiqueta="Comercios elegidos">
          {elegidos.map((id) => <Chip key={id} texto={`Quitar ${nombres[id] ?? id}`} seleccionado onPress={() => onCambio(elegidos.filter((x) => x !== id), nombres)} />)}
        </GrupoChips>
      ) : null}
    </View>
  );
}

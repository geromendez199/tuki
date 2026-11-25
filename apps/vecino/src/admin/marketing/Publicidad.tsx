// Publicidad: banners del inicio y comercios destacados, con vigencia, prioridad y estadísticas.
import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminLocales, useAds, useEstadoAd, useGuardarAd } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { fechaAR, fechaCorta } from '@tuki/core/src/domain/finanzas';
import { ETIQUETA_ANUNCIO, tasaClics, validarAnuncio, type Anuncio, type DatosAnuncio, type TipoAnuncio } from '@tuki/core/src/domain/publicidad';
import { Bloque, Panel } from '../Panel';
import { TablaDatos, type Columna } from '../ui/TablaDatos';

const dia = (iso: string) => fechaAR(new Date(iso));

export function Publicidad() {
  const q = useAds(true);
  const estado = useEstadoAd();
  const [editando, setEditando] = useState<Anuncio | 'nuevo' | null>(null);
  const columnas: Columna<Anuncio>[] = [
    { id: 't', titulo: 'Anuncio', peso: 2.2, valor: (a) => a.titulo, celda: (a) => <View><Texto variante="enfasis" numberOfLines={1}>{a.titulo}</Texto><Texto variante="nota" tono="secundario" numberOfLines={1}>{ETIQUETA_ANUNCIO[a.tipo]}{a.comercio_nombre ? ` · ${a.comercio_nombre}` : ''}</Texto></View> },
    { id: 'v', titulo: 'Vigencia', peso: 1.3, valor: (a) => a.desde, celda: (a) => <Texto variante="cuerpo">{fechaCorta(dia(a.desde))} al {fechaCorta(dia(a.hasta))}</Texto> },
    { id: 'p', titulo: 'Prioridad', peso: 0.9, alinear: 'der', valor: (a) => a.prioridad, celda: (a) => <Texto variante="cuerpo" tabular>{a.prioridad}</Texto> },
    { id: 'r', titulo: 'Resultados', peso: 1.6, alinear: 'der', valor: (a) => a.impresiones, celda: (a) => <View style={{ alignItems: 'flex-end' }}><Texto variante="cuerpo" tabular>{a.impresiones} vistas · {a.clics} toques</Texto>{tasaClics(a) !== null ? <Texto variante="nota" tono="secundario">{String(tasaClics(a)).replace('.', ',')} % de toques</Texto> : null}</View> },
    { id: 'e', titulo: 'Estado', peso: 1.2, celda: (a) => <Insignia texto={a.vigente ? 'Se muestra' : a.activo ? 'Fuera de fecha' : 'Apagado'} tono={a.vigente ? 'ok' : 'neutro'} /> },
    { id: 'a', titulo: 'Acción', peso: 1.8, alinear: 'der', celda: (a) => (
      <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        <Boton texto="Editar" variante="fantasma" onPress={() => setEditando(a)} />
        <Boton texto={a.activo ? 'Apagar' : 'Activar'} variante="secundario" cargando={estado.isPending} onPress={() => estado.mutate({ id: a.id, activo: !a.activo })} />
      </View>
    ) },
  ];
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario">Los banners aparecen arriba en el inicio de los clientes y los comercios destacados en una sección propia. Un comercio suspendido no se promociona. Las imágenes se cargan por dirección https (todavía no hay subida de archivos).</Texto>
      <View style={{ flexDirection: 'row' }}>{editando === null ? <Boton texto="Nueva publicidad" icono="mas" onPress={() => setEditando('nuevo')} /> : null}</View>
      {estado.isError ? <Aviso tono="error" texto={mensajeDeError(estado.error)} /> : null}
      {editando !== null ? <Editor key={editando === 'nuevo' ? 'nuevo' : editando.id} anuncio={editando === 'nuevo' ? null : editando} onCerrar={() => setEditando(null)} /> : null}
      <Bloque>
        <Panel titulo="Publicidad" ancho={700}>
          <TablaDatos etiqueta="Publicidad" columnas={columnas} filas={q.data} clave={(a) => a.id} cargando={q.isLoading} error={q.error ? mensajeDeError(q.error) : null}
            vacio={{ icono: 'megafono', titulo: 'Todavía no hay publicidad', texto: 'Armá el primer banner o destacá un comercio con "Nueva publicidad".' }} />
        </Panel>
      </Bloque>
    </View>
  );
}

function Editor({ anuncio, onCerrar }: { anuncio: Anuncio | null; onCerrar: () => void }) {
  const guardar = useGuardarAd();
  const hoy = fechaAR(new Date());
  const [d, setD] = useState<DatosAnuncio>(() => anuncio
    ? { tipo: anuncio.tipo, titulo: anuncio.titulo, comercio: anuncio.comercio ?? '', imagen: anuncio.imagen ?? '', prioridad: String(anuncio.prioridad), desde: dia(anuncio.desde), hasta: dia(anuncio.hasta) }
    : { tipo: 'home_banner', titulo: '', comercio: '', imagen: '', prioridad: '50', desde: hoy, hasta: fechaAR(new Date(Date.now() + 30 * 86_400_000)) });
  const [nombre, setNombre] = useState(anuncio?.comercio_nombre ?? '');
  const [busca, setBusca] = useState('');
  const locales = useAdminLocales(busca.trim(), 0, busca.trim().length >= 2);
  const [intentado, setIntentado] = useState(false);
  const errores = validarAnuncio(d);
  const err = (k: keyof DatosAnuncio) => (intentado ? errores[k] ?? null : null);
  const set = (p: Partial<DatosAnuncio>) => setD((x) => ({ ...x, ...p }));
  const enviar = () => {
    setIntentado(true);
    if (Object.keys(errores).length > 0) return;
    guardar.mutate({ id: anuncio?.id ?? null, datos: { tipo: d.tipo, titulo: d.titulo.trim(), comercio: d.comercio || null, imagen: d.tipo === 'home_banner' ? d.imagen.trim() : null, prioridad: Number(d.prioridad), desde: `${d.desde}T00:00:00-03:00`, hasta: `${d.hasta}T23:59:59-03:00`, activo: anuncio?.activo ?? true } }, { onSuccess: onCerrar });
  };
  return (
    <Bloque>
      <Panel titulo={anuncio ? 'Editar publicidad' : 'Nueva publicidad'} ancho={760}>
        <GrupoChips etiqueta="Tipo">
          {(Object.keys(ETIQUETA_ANUNCIO) as TipoAnuncio[]).map((t) => <Chip key={t} texto={ETIQUETA_ANUNCIO[t]} seleccionado={d.tipo === t} onPress={() => set({ tipo: t })} />)}
        </GrupoChips>
        <Grilla>
          <Campo etiqueta="Título" valor={d.titulo} onCambio={(v) => set({ titulo: v })} maxLength={80} error={err('titulo')} />
          <Campo etiqueta="Prioridad (0 a 100, mayor se muestra primero)" valor={d.prioridad} onCambio={(v) => set({ prioridad: v })} teclado="number-pad" error={err('prioridad')} />
          {d.tipo === 'home_banner' ? <Campo etiqueta="Imagen (dirección https)" valor={d.imagen} onCambio={(v) => set({ imagen: v })} autoCapitalize="none" placeholder="https://…" error={err('imagen')} /> : <View />}
          <Campo etiqueta="Desde (AAAA-MM-DD)" valor={d.desde} onCambio={(v) => set({ desde: v })} maxLength={10} error={err('desde')} />
          <Campo etiqueta="Hasta (AAAA-MM-DD)" valor={d.hasta} onCambio={(v) => set({ hasta: v })} maxLength={10} error={err('hasta')} />
        </Grilla>
        <View style={{ gap: espacio[2] }}>
          <Campo etiqueta={d.tipo === 'home_banner' ? 'Comercio al que lleva (opcional)' : 'Comercio a destacar'} valor={busca} onCambio={setBusca} placeholder="Buscá un comercio" autoCapitalize="none" error={err('comercio')} />
          {d.comercio ? <Texto variante="nota" tono="secundario">Elegido: {nombre || d.comercio}</Texto> : null}
          {(locales.data ?? []).slice(0, 5).length > 0 && busca.trim().length >= 2 ? (
            <GrupoChips etiqueta="Resultados de la búsqueda">
              {(locales.data ?? []).slice(0, 5).map((l) => <Chip key={l.id} texto={l.nombre} seleccionado={d.comercio === l.id} onPress={() => { set({ comercio: l.id }); setNombre(l.nombre); setBusca(''); }} />)}
            </GrupoChips>
          ) : null}
          {d.comercio && d.tipo === 'home_banner' ? <Boton texto="Quitar el comercio" variante="fantasma" onPress={() => { set({ comercio: '' }); setNombre(''); }} /> : null}
        </View>
        {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
        <View style={{ flexDirection: 'row', gap: espacio[2] }}>
          <Boton texto="Guardar" cargando={guardar.isPending} onPress={enviar} />
          <Boton texto="Cancelar" variante="fantasma" onPress={onCerrar} />
        </View>
      </Panel>
    </Bloque>
  );
}

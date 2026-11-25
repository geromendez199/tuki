// Zonas de reparto por barrio: agrupar barrios, apagar un barrio o una zona entera y cobrar un recargo por zona.
import { useState } from 'react';
import { View } from 'react-native';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useBarrioActivo, useGuardarZona, useZonaBarrios, useZonas } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { buscarBarrios } from '@tuki/core/src/domain/barrios';
import { parsearMonto } from '@tuki/core/src/domain/finanzas';
import { barriosSinZona, type BarrioZona, type Zona } from '@tuki/core/src/domain/plataforma';
import { Bloque, Panel } from '../Panel';
import { TablaDatos, type Columna } from '../ui/TablaDatos';

export function Zonas() {
  const q = useZonas(true);
  const [nueva, setNueva] = useState(false);
  if (q.isLoading) return <EstadoCarga etiqueta="Cargando zonas" />;
  if (q.error) return <Aviso tono="error" texto={mensajeDeError(q.error)} />;
  const d = q.data!;
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario">Las direcciones de los clientes son texto, así que la zona se decide por el barrio que eligen. Un barrio o zona apagados no reciben envíos (siguen pudiendo retirar). El recargo de la zona se suma al de lluvia, hasta 5 veces el envío.</Texto>
      <View style={{ flexDirection: 'row' }}>{!nueva ? <Boton texto="Nueva zona" icono="mas" onPress={() => setNueva(true)} /> : null}</View>
      {nueva ? <FormZona zona={null} onCerrar={() => setNueva(false)} /> : null}
      {d.zonas.map((z) => <PanelZona key={z.id} zona={z} sinZona={barriosSinZona(d.barrios)} />)}
      <Bloque>
        <Panel titulo="Barrios" bajada="Apagá un barrio para que deje de recibir envíos." ancho={700}>
          <TablaBarrios barrios={d.barrios} zonas={d.zonas} />
        </Panel>
      </Bloque>
    </View>
  );
}

function FormZona({ zona, onCerrar }: { zona: Zona | null; onCerrar: () => void }) {
  const guardar = useGuardarZona();
  const [nombre, setNombre] = useState(zona?.nombre ?? '');
  const [recargo, setRecargo] = useState(zona ? String(zona.recargo).replace('.', ',') : '1');
  const r = parsearMonto(recargo);
  const errR = r === null || r < 1 || r > 5 ? 'Entre 1 y 5 veces el envío' : null;
  const errN = nombre.trim().length < 2 ? 'Al menos 2 caracteres' : null;
  return (
    <Bloque>
      <Panel titulo={zona ? `Editar ${zona.nombre}` : 'Nueva zona'} ancho={700}>
        <Campo etiqueta="Nombre de la zona" valor={nombre} onCambio={setNombre} maxLength={60} error={nombre ? errN : null} />
        <Campo etiqueta="Recargo del envío (1 = sin recargo)" valor={recargo} onCambio={setRecargo} teclado="decimal-pad" error={errR} />
        {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
        <View style={{ flexDirection: 'row', gap: espacio[2] }}>
          <Boton texto={zona ? 'Guardar' : 'Crear zona'} cargando={guardar.isPending} deshabilitado={!!errR || !!errN || r === null} onPress={() => r !== null && guardar.mutate({ id: zona?.id ?? null, nombre: nombre.trim(), recargo: r, activa: zona?.activa ?? true }, { onSuccess: onCerrar })} />
          <Boton texto="Cancelar" variante="fantasma" onPress={onCerrar} />
        </View>
      </Panel>
    </Bloque>
  );
}

function PanelZona({ zona, sinZona }: { zona: Zona; sinZona: string[] }) {
  const guardar = useGuardarZona();
  const barrios = useZonaBarrios();
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState('');
  const candidatos = texto.trim().length >= 2 ? buscarBarrios(texto, sinZona).slice(0, 6) : [];
  const poner = (lista: string[]) => barrios.mutate({ zona: zona.id, barrios: lista });
  if (editando) return <FormZona zona={zona} onCerrar={() => setEditando(false)} />;
  return (
    <Bloque>
      <Panel titulo={zona.nombre} bajada={`${zona.barrios.length} barrio(s) · ${zona.pedidos} pedido(s) en 7 días${zona.recargo > 1 ? ` · recargo ×${zona.recargo}` : ''}`} ancho={700}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], flexWrap: 'wrap' }}>
          <Insignia texto={zona.activa ? 'Activa' : 'Apagada: sin envíos'} tono={zona.activa ? 'ok' : 'error'} />
          <Boton texto="Editar" variante="fantasma" onPress={() => setEditando(true)} />
          <Boton texto={zona.activa ? 'Apagar zona' : 'Activar zona'} variante={zona.activa ? 'peligro' : 'secundario'} cargando={guardar.isPending} onPress={() => guardar.mutate({ id: zona.id, nombre: zona.nombre, recargo: zona.recargo, activa: !zona.activa })} />
        </View>
        {zona.barrios.length === 0 ? <Texto variante="nota" tono="terciario">Todavía no tiene barrios.</Texto> : (
          <GrupoChips etiqueta={`Barrios de ${zona.nombre}`}>
            {zona.barrios.map((b) => <Chip key={b} texto={`Quitar ${b}`} seleccionado onPress={() => poner(zona.barrios.filter((x) => x !== b))} />)}
          </GrupoChips>
        )}
        <Campo etiqueta="Agregar barrios" valor={texto} onCambio={setTexto} placeholder="Buscá un barrio sin zona" autoCapitalize="none" />
        {candidatos.length > 0 ? (
          <GrupoChips etiqueta="Barrios sin zona">
            {candidatos.map((b) => <Chip key={b} texto={`Agregar ${b}`} seleccionado={false} onPress={() => { poner([...zona.barrios, b]); setTexto(''); }} />)}
          </GrupoChips>
        ) : null}
        {barrios.isError ? <Aviso tono="error" texto={mensajeDeError(barrios.error)} /> : null}
        {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      </Panel>
    </Bloque>
  );
}

function TablaBarrios({ barrios, zonas }: { barrios: BarrioZona[]; zonas: Zona[] }) {
  const set = useBarrioActivo();
  const nombreZona = (id: string | null) => zonas.find((z) => z.id === id)?.nombre ?? 'Sin zona';
  const columnas: Columna<BarrioZona>[] = [
    { id: 'n', titulo: 'Barrio', peso: 2, valor: (b) => b.nombre, celda: (b) => <Texto variante="enfasis">{b.nombre}</Texto> },
    { id: 'z', titulo: 'Zona', peso: 1.6, valor: (b) => nombreZona(b.zona), celda: (b) => <Texto variante="cuerpo" tono={b.zona ? 'principal' : 'terciario'}>{nombreZona(b.zona)}</Texto> },
    { id: 'e', titulo: 'Envíos', peso: 1.3, celda: (b) => <Insignia texto={b.activo ? 'Habilitados' : 'Apagados'} tono={b.activo ? 'ok' : 'error'} /> },
    { id: 'a', titulo: 'Acción', peso: 1.2, alinear: 'der', celda: (b) => <Boton texto={b.activo ? 'Apagar' : 'Activar'} variante={b.activo ? 'fantasma' : 'secundario'} onPress={() => set.mutate({ barrio: b.nombre, activo: !b.activo })} /> },
  ];
  return (
    <View style={{ gap: espacio[2] }}>
      {set.isError ? <Aviso tono="error" texto={mensajeDeError(set.error)} /> : null}
      <TablaDatos etiqueta="Barrios" columnas={columnas} filas={barrios} clave={(b) => b.nombre} vacio={{ icono: 'lugar', titulo: 'No hay barrios cargados' }} />
    </View>
  );
}

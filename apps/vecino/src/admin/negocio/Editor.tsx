// Comercios: lista con búsqueda y paginación. Al elegir uno se abre su editor con las secciones del negocio.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Icon } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { useAdminLocales, useLocalAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { Pestanas } from './Pestanas';
import { Datos } from './Datos';
import { Entrega } from './Entrega';
import { Horario } from './Horario';
import { Contactos } from './Contactos';
import { Productos } from './Productos';
import { Servicios } from './Servicios';
import { Fiscal } from './Fiscal';
import { EquipoAdmin } from './EquipoAdmin';
import { Verificacion } from './Verificacion';
import { Segmentado } from '@tuki/core/src/ui/Controles';

type Seccion = 'datos' | 'entrega' | 'horario' | 'contactos' | 'productos' | 'servicios' | 'fiscal' | 'equipo';
const SECCIONES: { id: Seccion; texto: string }[] = [
  { id: 'datos', texto: 'Datos' },
  { id: 'entrega', texto: 'Entrega' },
  { id: 'horario', texto: 'Horario' },
  { id: 'contactos', texto: 'Contacto' },
  { id: 'productos', texto: 'Productos' },
  { id: 'servicios', texto: 'Servicios' },
  { id: 'fiscal', texto: 'Fiscal y comisión' },
  { id: 'equipo', texto: 'Equipo y acceso' },
];

export function EditorNegocios() {
  const [id, setId] = useState<string | null>(null);
  const [inicial, setInicial] = useState<Seccion>('datos');
  const [vista, setVista] = useState<'lista' | 'verificacion'>('lista');
  if (id !== null) return <DetalleNegocio id={id} inicial={inicial} onVolver={() => setId(null)} />;
  return (
    <View style={{ gap: espacio[4] }}>
      <Segmentado etiqueta="Vista de comercios" valor={vista} onCambio={setVista} opciones={[{ valor: 'lista', texto: 'Todos los comercios' }, { valor: 'verificacion', texto: 'Verificación' }]} />
      {vista === 'lista' ? <ListaNegocios onElegir={(x) => { setInicial('datos'); setId(x); }} /> : <Verificacion onElegir={(x) => { setInicial('fiscal'); setId(x); }} />}
    </View>
  );
}

function ListaNegocios({ onElegir }: { onElegir: (id: string) => void }) {
  const { c } = useTema();
  const [texto, setTexto] = useState('');
  const [pagina, setPagina] = useState(0);
  const lista = useAdminLocales(texto.trim(), pagina, true);
  const filas = lista.data ?? [];
  return (
    <View style={{ gap: espacio[4] }}>
      <Campo etiqueta="Buscar comercio por nombre, rubro o barrio" valor={texto} onCambio={(v) => { setTexto(v); setPagina(0); }} placeholder="Ej.: veterinaria, Fátima, Tu Forma" autoCapitalize="none" />
      {lista.isLoading ? <EstadoCarga etiqueta="Buscando comercios" /> : null}
      {lista.error ? <Aviso tono="error" texto={mensajeDeError(lista.error)} /> : null}
      {lista.data && filas.length === 0 ? <EstadoVacio icono="tienda" titulo="No encontramos comercios" texto="Probá con otro nombre, rubro o barrio." /> : null}
      <View style={{ borderWidth: 1, borderColor: c.linea, borderRadius: radio.lg, backgroundColor: c.superficie, overflow: 'hidden' }}>
        {filas.map((l, i) => (
          <Pressable
            key={l.id}
            onPress={() => onElegir(l.id)}
            accessibilityRole="button"
            accessibilityLabel={`Editar ${l.nombre}, ${l.rubro}, ${l.productos} productos`}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: TOQUE_MIN + espacio[2], paddingHorizontal: espacio[4], paddingVertical: espacio[3], borderTopWidth: i === 0 ? 0 : 1, borderColor: c.linea }, pressed && { backgroundColor: c.superficieHundida }]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Texto variante="enfasis" numberOfLines={1}>{l.nombre}</Texto>
              <Texto variante="nota" tono="secundario" numberOfLines={1}>{l.rubro} · {l.barrio} · {l.productos} productos{l.servicios ? ` · ${l.servicios} servicios` : ''}</Texto>
            </View>
            {l.ficticio ? <Insignia texto="Prueba" tono="alerta" /> : null}
            {l.sinCargarEnvio ? <Insignia texto="Sin envío" /> : null}
            <Icon name="flecha" size={20} color={c.texto3} />
          </Pressable>
        ))}
      </View>
      {filas.length === 20 || pagina > 0 ? (
        <View style={{ flexDirection: 'row', gap: espacio[2], justifyContent: 'space-between' }}>
          <Boton texto="Anterior" variante="secundario" deshabilitado={pagina === 0} onPress={() => setPagina(Math.max(0, pagina - 1))} />
          <Texto variante="nota" tono="secundario">Página {pagina + 1}</Texto>
          <Boton texto="Siguiente" variante="secundario" deshabilitado={filas.length < 20} onPress={() => setPagina(pagina + 1)} />
        </View>
      ) : null}
    </View>
  );
}

function DetalleNegocio({ id, inicial, onVolver }: { id: string; inicial: Seccion; onVolver: () => void }) {
  const { c } = useTema();
  const q = useLocalAdmin(id);
  const [seccion, setSeccion] = useState<Seccion>(inicial);
  if (q.isLoading) return <EstadoCarga etiqueta="Cargando el comercio" />;
  if (q.error) return <Aviso tono="error" texto={mensajeDeError(q.error)} />;
  const local = q.data;
  if (!local) return <EstadoVacio icono="tienda" titulo="Este comercio ya no existe" texto="Volvé a la lista para buscar otro." />;
  return (
    <View style={{ gap: espacio[4] }}>
      <Pressable onPress={onVolver} accessibilityRole="button" accessibilityLabel="Volver a la lista de comercios" style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2], minHeight: TOQUE_MIN, alignSelf: 'flex-start' }}>
        <Icon name="volver" size={20} color={c.marca} />
        <Texto variante="etiqueta" tono="marca">Todos los comercios</Texto>
      </Pressable>
      <View style={{ gap: 2 }}>
        <Texto variante="titulo">{local.nombre}</Texto>
        <Texto variante="nota" tono="secundario">{local.rubro} · {local.barrio}</Texto>
      </View>
      <Pestanas etiqueta={`Secciones de ${local.nombre}`} opciones={SECCIONES} actual={seccion} onCambio={setSeccion} />
      <View key={`${local.id}-${seccion}`} style={{ gap: espacio[4] }}>
        {seccion === 'datos' ? <Datos local={local} /> : null}
        {seccion === 'entrega' ? <Entrega local={local} /> : null}
        {seccion === 'horario' ? <Horario local={local} /> : null}
        {seccion === 'contactos' ? <Contactos local={local} /> : null}
        {seccion === 'productos' ? <Productos local={local} /> : null}
        {seccion === 'servicios' ? <Servicios local={local} /> : null}
        {seccion === 'fiscal' ? <Fiscal local={local} /> : null}
        {seccion === 'equipo' ? <EquipoAdmin local={local} /> : null}
      </View>
    </View>
  );
}

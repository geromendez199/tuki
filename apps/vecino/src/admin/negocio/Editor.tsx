// Un negocio por pestaña. Dentro de cada una: datos, entrega, horario, contactos, productos y servicios.
import { useState } from 'react';
import { View } from 'react-native';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useCatalogo } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { Pestanas } from './Pestanas';
import { Datos } from './Datos';
import { Entrega } from './Entrega';
import { Horario } from './Horario';
import { Contactos } from './Contactos';
import { Productos } from './Productos';
import { Servicios } from './Servicios';

type Seccion = 'datos' | 'entrega' | 'horario' | 'contactos' | 'productos' | 'servicios';
const SECCIONES: { id: Seccion; texto: string }[] = [
  { id: 'datos', texto: 'Datos' },
  { id: 'entrega', texto: 'Entrega' },
  { id: 'horario', texto: 'Horario' },
  { id: 'contactos', texto: 'Contacto' },
  { id: 'productos', texto: 'Productos' },
  { id: 'servicios', texto: 'Servicios' },
];

export function EditorNegocios() {
  const catalogo = useCatalogo();
  const [negocioId, setNegocioId] = useState<string | null>(null);
  const [seccion, setSeccion] = useState<Seccion>('datos');
  if (catalogo.isLoading) return <EstadoCarga etiqueta="Cargando comercios" />;
  if (catalogo.error) return <Aviso tono="error" texto={mensajeDeError(catalogo.error)} />;
  const negocios = catalogo.data ?? [];
  const actual = negocios.find((n) => n.id === (negocioId ?? negocios[0]?.id));
  if (!actual) return <Texto variante="nota" tono="secundario">No hay comercios cargados.</Texto>;
  return (
    <View style={{ gap: espacio[4] }}>
      <Pestanas
        etiqueta="Comercios"
        opciones={negocios.map((n) => ({ id: n.id, texto: n.nombre }))}
        actual={actual.id}
        onCambio={(id) => { setNegocioId(id); setSeccion('datos'); }}
      />
      <Pestanas etiqueta={`Secciones de ${actual.nombre}`} opciones={SECCIONES} actual={seccion} onCambio={setSeccion} />
      <View key={actual.id} style={{ gap: espacio[4] }}>
        {seccion === 'datos' ? <Datos local={actual} /> : null}
        {seccion === 'entrega' ? <Entrega local={actual} /> : null}
        {seccion === 'horario' ? <Horario local={actual} /> : null}
        {seccion === 'contactos' ? <Contactos local={actual} /> : null}
        {seccion === 'productos' ? <Productos local={actual} /> : null}
        {seccion === 'servicios' ? <Servicios local={actual} /> : null}
      </View>
    </View>
  );
}

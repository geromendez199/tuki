// Selector de barrio con búsqueda: 39 barrios no entran cómodos en una fila de chips.
import React, { useState } from 'react';
import { View } from 'react-native';
import { Campo, Chip, GrupoChips } from './Controles';
import { Aviso } from './Estados';
import { Texto } from './Texto';
import { espacio } from './tokens';
import { BARRIOS_RAFAELA, buscarBarrios } from '../domain/barrios';

const VISIBLES_SIN_BUSCAR = 12;

export function SelectorBarrio({
  valor,
  onCambio,
  opciones = BARRIOS_RAFAELA,
  error,
  etiqueta = 'Barrio',
}: {
  valor: string;
  onCambio: (barrio: string) => void;
  opciones?: readonly string[];
  error?: string | null;
  etiqueta?: string;
}) {
  const [busqueda, setBusqueda] = useState('');
  const filtrados = buscarBarrios(busqueda, opciones);
  const sinBuscar = busqueda.trim() === '';
  let visibles = sinBuscar ? filtrados.slice(0, VISIBLES_SIN_BUSCAR) : filtrados;
  if (valor && !visibles.includes(valor) && opciones.includes(valor)) visibles = [valor, ...visibles];
  const ocultos = sinBuscar ? Math.max(0, filtrados.length - visibles.length) : 0;

  return (
    <View style={{ gap: espacio[2] }}>
      <Texto variante="etiqueta">{etiqueta}</Texto>
      {opciones.length > VISIBLES_SIN_BUSCAR ? (
        <Campo etiqueta={`Buscar ${etiqueta.toLowerCase()}`} valor={busqueda} onCambio={setBusqueda} placeholder="Ej.: Fátima, Villa Rosas" autoCapitalize="none" />
      ) : null}
      <GrupoChips etiqueta={etiqueta}>
        {visibles.map((b) => (
          <Chip key={b} texto={b} seleccionado={valor === b} onPress={() => onCambio(b)} />
        ))}
      </GrupoChips>
      {ocultos > 0 ? (
        <Texto variante="nota" tono="secundario">
          Hay {ocultos} barrios más: escribí el nombre para encontrarlo.
        </Texto>
      ) : null}
      {!sinBuscar && filtrados.length === 0 ? <Texto variante="nota" tono="secundario">No encontramos ese barrio.</Texto> : null}
      {error ? <Aviso tono="error" texto={error} /> : null}
    </View>
  );
}

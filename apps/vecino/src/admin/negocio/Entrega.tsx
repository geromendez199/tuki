// Entrega: costo, demora y barrios que cubre el envío (la lista oficial de Rafaela).
import { useState } from 'react';
import { View } from 'react-native';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminGuardarLocal } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { BARRIOS_RAFAELA, buscarBarrios } from '@tuki/core/src/domain/barrios';
import type { Local } from '@tuki/core/src/domain/types';

export function Entrega({ local }: { local: Local }) {
  const guardar = useAdminGuardarLocal();
  const [envio, setEnvio] = useState(String(local.envio / 100));
  const [demoraMin, setDemoraMin] = useState(String(local.demora.min));
  const [demoraMax, setDemoraMax] = useState(String(local.demora.max));
  const [barrios, setBarrios] = useState<string[]>(local.barriosEnvio);
  const [busqueda, setBusqueda] = useState('');
  const enviarCentavos = Math.round(Number(envio.replace(',', '.')) * 100);
  const min = Number(demoraMin), max = Number(demoraMax);
  const errorDemora = min > max ? 'El mínimo no puede ser mayor que el máximo.' : null;
  const cambio = enviarCentavos !== local.envio || min !== local.demora.min || max !== local.demora.max || barrios.join('|') !== local.barriosEnvio.join('|');
  const alternar = (b: string) => setBarrios(barrios.includes(b) ? barrios.filter((x) => x !== b) : [...barrios, b]);
  return (
    <View style={{ gap: espacio[4] }}>
      <Campo etiqueta="Costo del envío ($)" valor={envio} onCambio={setEnvio} teclado="numeric" />
      <View style={{ flexDirection: 'row', gap: espacio[3] }}>
        <View style={{ flex: 1 }}><Campo etiqueta="Demora mínima (min)" valor={demoraMin} onCambio={setDemoraMin} teclado="numeric" /></View>
        <View style={{ flex: 1 }}><Campo etiqueta="Demora máxima (min)" valor={demoraMax} onCambio={setDemoraMax} teclado="numeric" error={errorDemora} /></View>
      </View>
      <Texto variante="etiqueta">Barrios que cubre el envío · {barrios.length} de {BARRIOS_RAFAELA.length}</Texto>
      <Campo etiqueta="Buscar barrio" valor={busqueda} onCambio={setBusqueda} autoCapitalize="none" placeholder="Ej.: Fátima" />
      <GrupoChips etiqueta="Barrios de envío">
        {buscarBarrios(busqueda).map((b) => (
          <Chip key={b} texto={b} seleccionado={barrios.includes(b)} onPress={() => alternar(b)} />
        ))}
      </GrupoChips>
      <View style={{ flexDirection: 'row', gap: espacio[2] }}>
        <Boton texto="Toda la ciudad" variante="secundario" onPress={() => setBarrios([...BARRIOS_RAFAELA])} />
        <Boton texto="Ninguno (solo retiro)" variante="secundario" onPress={() => setBarrios([])} />
      </View>
      {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      <Boton
        texto={cambio ? 'Guardar entrega' : 'Sin cambios para guardar'}
        ancho
        deshabilitado={!cambio || !!errorDemora || Number.isNaN(enviarCentavos)}
        cargando={guardar.isPending}
        onPress={() => guardar.mutate({ local: local.id, datos: { envio_centavos: enviarCentavos, demora_min_min: min, demora_max_min: max, barrios_envio: barrios } })}
      />
    </View>
  );
}

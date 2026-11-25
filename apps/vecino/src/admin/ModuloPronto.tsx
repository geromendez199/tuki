// Pantalla honesta de un módulo todavía no construido: qué va a resolver y qué le falta. No simula datos.
import { View } from 'react-native';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import type { Modulo } from './modulos';
import { Panel } from './Panel';

export function ModuloPronto({ modulo }: { modulo: Modulo }) {
  const p = modulo.pronto;
  return (
    <View style={{ gap: espacio[4] }}>
      <Aviso tono="info" texto="Este módulo todavía no está disponible. El almacenamiento de datos ya está listo; falta la pantalla y sus acciones." />
      {p ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Panel titulo="Qué va a resolver" bajada={p.resumen} ancho={420}>
          {p.incluye.map((x) => (
            <Texto key={x} variante="cuerpo">• {x}</Texto>
          ))}
        </Panel>
        </View>
      ) : null}
      {p?.bloqueo ? <Aviso tono="alerta" texto={p.bloqueo} /> : null}
    </View>
  );
}

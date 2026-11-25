// Horario semanal. Cada día abierto tiene su franja; los días con el mismo horario se agrupan al guardar.
import { useState } from 'react';
import { View } from 'react-native';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { Chip } from '@tuki/core/src/ui/Controles';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminGuardarLocal } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import type { Franja, Local } from '@tuki/core/src/domain/types';

const DIAS: { n: number; t: string }[] = [
  { n: 1, t: 'Lunes' }, { n: 2, t: 'Martes' }, { n: 3, t: 'Miércoles' }, { n: 4, t: 'Jueves' }, { n: 5, t: 'Viernes' }, { n: 6, t: 'Sábado' }, { n: 0, t: 'Domingo' },
];
type Dia = { abierto: boolean; desde: string; hasta: string };
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function desdeFranjas(franjas: Franja[]): Record<number, Dia> {
  const out: Record<number, Dia> = {};
  for (const d of DIAS) out[d.n] = { abierto: false, desde: '08:00', hasta: '20:00' };
  for (const fr of franjas) for (const n of fr.dias) out[n] = { abierto: true, desde: fr.desde, hasta: fr.hasta };
  return out;
}

function aFranjas(dias: Record<number, Dia>): Franja[] {
  const grupos = new Map<string, Franja>();
  for (const d of DIAS) {
    const v = dias[d.n];
    if (!v.abierto) continue;
    const clave = `${v.desde}-${v.hasta}`;
    const g = grupos.get(clave) ?? { dias: [], desde: v.desde, hasta: v.hasta };
    g.dias.push(d.n);
    grupos.set(clave, g);
  }
  return [...grupos.values()];
}

export function Horario({ local }: { local: Local }) {
  const guardar = useAdminGuardarLocal();
  const [dias, setDias] = useState<Record<number, Dia>>(() => desdeFranjas(local.horario));
  const actual = JSON.stringify(aFranjas(desdeFranjas(local.horario)));
  const nuevo = JSON.stringify(aFranjas(dias));
  const invalido = DIAS.some((d) => dias[d.n].abierto && (!HORA.test(dias[d.n].desde) || !HORA.test(dias[d.n].hasta) || dias[d.n].desde >= dias[d.n].hasta));
  const cambio = actual !== nuevo;
  const set = (n: number, p: Partial<Dia>) => setDias({ ...dias, [n]: { ...dias[n], ...p } });
  return (
    <View style={{ gap: espacio[3] }}>
      {DIAS.map((d) => {
        const v = dias[d.n];
        return (
          <View key={d.n} style={{ gap: espacio[2] }}>
            <Chip texto={`${d.t}: ${v.abierto ? `${v.desde} a ${v.hasta}` : 'cerrado'}`} seleccionado={v.abierto} onPress={() => set(d.n, { abierto: !v.abierto })} />
            {v.abierto ? (
              <View style={{ flexDirection: 'row', gap: espacio[3] }}>
                <View style={{ flex: 1 }}><Campo etiqueta={`${d.t} desde`} valor={v.desde} onCambio={(x) => set(d.n, { desde: x })} placeholder="08:00" /></View>
                <View style={{ flex: 1 }}><Campo etiqueta={`${d.t} hasta`} valor={v.hasta} onCambio={(x) => set(d.n, { hasta: x })} placeholder="20:00" /></View>
              </View>
            ) : null}
          </View>
        );
      })}
      {invalido ? <Aviso tono="error" texto="Revisá los horarios: usá HH:mm y que «desde» sea anterior a «hasta»." /> : null}
      {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      <Texto variante="nota" tono="terciario">Los días sin marcar figuran como cerrados.</Texto>
      <Boton
        texto={cambio ? 'Guardar horario' : 'Sin cambios para guardar'}
        ancho
        deshabilitado={!cambio || invalido}
        cargando={guardar.isPending}
        onPress={() => guardar.mutate({ local: local.id, datos: { horario: aFranjas(dias) } })}
      />
    </View>
  );
}

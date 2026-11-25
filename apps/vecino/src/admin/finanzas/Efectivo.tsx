import { useState } from 'react';
import { View } from 'react-native';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Insignia } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useRegistrarDeposito } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { parsearMonto, pesosAR, type ResumenFinanzas } from '@tuki/core/src/domain/finanzas';
import { Panel } from '../Panel';
import { TablaDatos, type Columna } from '../ui/TablaDatos';

type Rep = ResumenFinanzas['repartidores'][number];

export function Efectivo({ repartidores, puedeDepositar }: { repartidores: Rep[]; puedeDepositar: boolean }) {
  const [elegido, setElegido] = useState<Rep | null>(null);
  const columnas: Columna<Rep>[] = [
    { id: 'n', titulo: 'Repartidor', peso: 2, valor: (r) => r.nombre, celda: (r) => <Texto variante="enfasis" numberOfLines={1}>{r.nombre}</Texto> },
    { id: 'e', titulo: 'Efectivo a depositar', peso: 1.6, alinear: 'der', valor: (r) => r.efectivo, celda: (r) => <Texto variante="enfasis" tabular>{pesosAR(r.efectivo)}</Texto> },
    { id: 't', titulo: 'Tope', peso: 1.2, alinear: 'der', valor: (r) => r.tope, celda: (r) => <Texto variante="nota" tono="secundario" tabular>{pesosAR(r.tope)}</Texto> },
    { id: 's', titulo: 'Estado', peso: 1.6, celda: (r) => <Insignia texto={r.bloqueado ? 'Bloqueado: debe depositar' : 'Puede tomar entregas'} tono={r.bloqueado ? 'error' : 'ok'} /> },
    { id: 'a', titulo: 'Acción', peso: 1.4, alinear: 'der', celda: (r) => (puedeDepositar && r.efectivo > 0 ? <Boton texto="Registrar depósito" variante="secundario" onPress={() => setElegido(r)} /> : <Texto variante="nota" tono="terciario">—</Texto>) },
  ];
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario">Efectivo que cada repartidor cobró y todavía no entregó a Tuki (comida y tarifa de servicio; el envío y la propina son suyos). Al llegar a su tope no puede tomar más entregas hasta depositar.</Texto>
      {elegido ? <PanelDeposito rep={elegido} onCerrar={() => setElegido(null)} /> : null}
      <TablaDatos etiqueta="Efectivo de repartidores" columnas={columnas} filas={repartidores} clave={(r) => r.id} vacio={{ icono: 'reparto', titulo: 'Todavía no hay repartidores con efectivo', texto: 'Aparecen cuando un repartidor aprobado entrega su primer pedido.' }} />
    </View>
  );
}

function PanelDeposito({ rep, onCerrar }: { rep: Rep; onCerrar: () => void }) {
  const dep = useRegistrarDeposito();
  const [monto, setMonto] = useState(String(rep.efectivo).replace('.', ','));
  const [nota, setNota] = useState('');
  const m = parsearMonto(monto);
  const valido = m !== null && m > 0 && m <= rep.efectivo;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      <Panel titulo={`Depósito de ${rep.nombre}`} bajada={`Tiene ${pesosAR(rep.efectivo)} para depositar. Queda en el libro mayor y en Auditoría.`} ancho={560}>
        <Campo etiqueta="Monto recibido" valor={monto} onCambio={setMonto} teclado="decimal-pad" error={monto && !valido ? `Un monto entre $0,01 y ${pesosAR(rep.efectivo)}` : null} />
        <Campo etiqueta="Nota (opcional)" valor={nota} onCambio={setNota} maxLength={200} />
        {dep.isError ? <Aviso tono="error" texto={mensajeDeError(dep.error)} /> : null}
        <View style={{ flexDirection: 'row', gap: espacio[2] }}>
          <Boton texto="Registrar depósito" cargando={dep.isPending} deshabilitado={!valido} onPress={() => m !== null && dep.mutate({ repartidor: rep.id, monto: m, nota: nota.trim() }, { onSuccess: onCerrar })} />
          <Boton texto="Cancelar" variante="fantasma" onPress={onCerrar} />
        </View>
      </Panel>
    </View>
  );
}

// Datos fiscales y comisión del comercio. La comisión se aplica a los pedidos que se entreguen desde que se guarda.
import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useDatosFiscales, useGuardarFiscal, usePermisosAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { cuitValido, ETIQUETA_KYB, formatearCuit, parsearMonto, type DatosFiscales } from '@tuki/core/src/domain/finanzas';
import type { Local } from '@tuki/core/src/domain/types';

export function Fiscal({ local }: { local: Local }) {
  const q = useDatosFiscales(local.id);
  if (q.isLoading) return <EstadoCarga etiqueta="Cargando datos fiscales" />;
  if (q.error) return <Aviso tono="error" texto={mensajeDeError(q.error)} />;
  return <Formulario local={local} actual={q.data ?? null} />;
}

function Formulario({ local, actual }: { local: Local; actual: DatosFiscales | null }) {
  const guardar = useGuardarFiscal(local.id);
  const puede = tienePermiso(usePermisosAdmin().data, 'merchants.edit_commission');
  const [razon, setRazon] = useState(actual?.razon_social ?? '');
  const [cuit, setCuit] = useState(actual ? formatearCuit(actual.cuit) : '');
  const [comision, setComision] = useState(actual ? String(actual.comision).replace('.', ',') : '');
  const pct = parsearMonto(comision);
  const errCuit = cuit && !cuitValido(cuit) ? 'El CUIT no es válido: revisá los 11 dígitos' : null;
  const errPct = comision && (pct === null || pct < 0 || pct > 100) ? 'Un porcentaje entre 0 y 100' : null;
  const valido = razon.trim().length >= 2 && cuitValido(cuit) && pct !== null && pct >= 0 && pct <= 100;
  const cambio = !actual || razon.trim() !== actual.razon_social || cuit.replace(/\D/g, '') !== actual.cuit || pct !== actual.comision;
  return (
    <View style={{ gap: espacio[5] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], flexWrap: 'wrap' }}>
        {actual ? <Insignia texto={`Verificación: ${ETIQUETA_KYB[actual.estado]}`} tono={actual.estado === 'approved' ? 'ok' : actual.estado === 'pending_review' ? 'alerta' : 'error'} /> : <Insignia texto="Sin datos fiscales" tono="alerta" />}
        <Texto variante="nota" tono="secundario">{actual ? `Comisión actual: ${actual.comision} %` : 'Mientras no se carguen, la comisión es 0 %.'}</Texto>
      </View>
      <Grilla>
        <Campo etiqueta="Razón social" valor={razon} onCambio={setRazon} maxLength={120} />
        <Campo etiqueta="CUIT" valor={cuit} onCambio={setCuit} teclado="numbers-and-punctuation" maxLength={13} placeholder="20-12345678-9" error={errCuit} />
        <Campo etiqueta="Comisión de Tuki (%)" valor={comision} onCambio={setComision} teclado="decimal-pad" placeholder="Ej.: 12,5" error={errPct} />
      </Grilla>
      {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      {guardar.isSuccess && !cambio ? <Aviso tono="ok" texto="Guardado. Aplica a los pedidos que se entreguen desde ahora." /> : null}
      {puede ? (
        <Boton texto={cambio ? 'Guardar datos fiscales' : 'Sin cambios para guardar'} ancho deshabilitado={!valido || !cambio} cargando={guardar.isPending} onPress={() => pct !== null && guardar.mutate({ razonSocial: razon.trim(), cuit, comision: pct })} />
      ) : (
        <Aviso tono="info" texto="Tu rol puede ver estos datos pero no modificarlos." />
      )}
      <Texto variante="nota" tono="terciario">La comisión se calcula sobre la comida, descontando lo que financie el comercio. Los pedidos ya entregados conservan la comisión con la que se contabilizaron: el libro mayor no se reescribe.</Texto>
    </View>
  );
}

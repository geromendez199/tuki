// Verificación, datos fiscales, comisión y datos bancarios del comercio.
// La comisión aplica a los pedidos que se entreguen desde que se guarda. Los datos bancarios solo los ve y edita quien tiene ese permiso.
import { useState } from 'react';
import { View } from 'react-native';
import { Grilla } from '../Grilla';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useDatosFiscales, useGuardarBanco, useGuardarFiscal, usePermisosAdmin, useResolverKyb } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { Documentos } from './Documentos';
import { ACCIONES_KYB, aliasValido, cbuValido, cuitValido, ETIQUETA_KYB, formatearCuit, parsearMonto, soloDigitos, type DatosFiscales } from '@tuki/core/src/domain/finanzas';
import type { Local } from '@tuki/core/src/domain/types';

export function Fiscal({ local }: { local: Local }) {
  const q = useDatosFiscales(local.id);
  if (q.isLoading) return <EstadoCarga etiqueta="Cargando datos fiscales" />;
  if (q.error) return <Aviso tono="error" texto={mensajeDeError(q.error)} />;
  const d = q.data ?? null;
  return (
    <View style={{ gap: espacio[6] }}>
      <Verificacion local={local} datos={d} />
      <FormFiscal local={local} actual={d} />
      <Documentos local={local} />
      <FormBanco local={local} actual={d} />
    </View>
  );
}

const tonoKyb = (e: DatosFiscales['estado']) => (e === 'approved' ? 'ok' : e === 'pending_review' ? 'alerta' : 'error');

function Verificacion({ local, datos }: { local: Local; datos: DatosFiscales | null }) {
  const resolver = useResolverKyb(local.id);
  const permisos = usePermisosAdmin().data;
  const [accion, setAccion] = useState<(typeof ACCIONES_KYB)['approved'][number] | null>(null);
  const [motivo, setMotivo] = useState('');
  const tieneFiscal = !!datos?.razon_social;
  const estado = datos?.estado ?? 'pending_review';
  const acciones = tieneFiscal ? ACCIONES_KYB[estado].filter((a) => tienePermiso(permisos, a.permiso)) : [];
  const confirmar = (a: NonNullable<typeof accion>) => resolver.mutate({ estado: a.a, motivo: motivo.trim() }, { onSuccess: () => { setAccion(null); setMotivo(''); } });
  return (
    <View style={{ gap: espacio[3] }}>
      <Texto variante="enfasis">Verificación</Texto>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], flexWrap: 'wrap' }}>
        <Insignia texto={tieneFiscal ? ETIQUETA_KYB[estado] : 'Sin datos fiscales'} tono={tieneFiscal ? tonoKyb(estado) : 'alerta'} />
        {datos?.motivo ? <Texto variante="nota" tono="secundario">Motivo: {datos.motivo}</Texto> : null}
      </View>
      {estado === 'suspended' ? <Aviso tono="alerta" texto="Este comercio no recibe pedidos nuevos mientras esté suspendido." /> : null}
      {!tieneFiscal ? <Texto variante="nota" tono="secundario">Cargá razón social y CUIT para poder verificarlo.</Texto> : null}
      {tieneFiscal && estado === 'pending_review' && !datos?.banco_cargado ? <Texto variante="nota" tono="secundario">Para aprobarlo hace falta cargar su CBU o alias.</Texto> : null}
      {acciones.length > 0 && !accion ? (
        <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
          {acciones.map((a) => (
            <Boton key={a.a} texto={a.texto} variante={a.a === 'rejected' || a.a === 'suspended' ? 'peligro' : 'secundario'} cargando={resolver.isPending} onPress={() => (a.pideMotivo ? setAccion(a) : confirmar(a))} />
          ))}
        </View>
      ) : null}
      {accion ? (
        <View style={{ gap: espacio[2] }}>
          <Campo etiqueta={`Motivo para ${accion.texto.toLowerCase()} (obligatorio)`} valor={motivo} onCambio={setMotivo} maxLength={200} />
          <View style={{ flexDirection: 'row', gap: espacio[2] }}>
            <Boton texto={accion.texto} variante="peligro" cargando={resolver.isPending} deshabilitado={motivo.trim().length < 3} onPress={() => confirmar(accion)} />
            <Boton texto="Cancelar" variante="fantasma" onPress={() => { setAccion(null); setMotivo(''); }} />
          </View>
        </View>
      ) : null}
      {resolver.isError ? <Aviso tono="error" texto={mensajeDeError(resolver.error)} /> : null}
    </View>
  );
}

function FormFiscal({ local, actual }: { local: Local; actual: DatosFiscales | null }) {
  const guardar = useGuardarFiscal(local.id);
  const puede = tienePermiso(usePermisosAdmin().data, 'merchants.edit_commission');
  const [razon, setRazon] = useState(actual?.razon_social ?? '');
  const [cuit, setCuit] = useState(actual?.cuit ? formatearCuit(actual.cuit) : '');
  const [comision, setComision] = useState(actual?.comision != null ? String(actual.comision).replace('.', ',') : '');
  const pct = parsearMonto(comision);
  const errCuit = cuit && !cuitValido(cuit) ? 'El CUIT no es válido: revisá los 11 dígitos' : null;
  const errPct = comision && (pct === null || pct < 0 || pct > 100) ? 'Un porcentaje entre 0 y 100' : null;
  const valido = razon.trim().length >= 2 && cuitValido(cuit) && pct !== null && pct >= 0 && pct <= 100;
  const cambio = !actual?.razon_social || razon.trim() !== actual.razon_social || soloDigitos(cuit) !== actual.cuit || pct !== actual.comision;
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="enfasis">Datos fiscales y comisión</Texto>
      <Texto variante="nota" tono="secundario">{actual?.comision != null ? `Comisión actual: ${actual.comision} %` : 'Mientras no se carguen, la comisión es 0 %.'}</Texto>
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

function FormBanco({ local, actual }: { local: Local; actual: DatosFiscales | null }) {
  const guardar = useGuardarBanco(local.id);
  const puede = tienePermiso(usePermisosAdmin().data, 'merchants.edit_bank');
  const [titular, setTitular] = useState(actual?.banco?.titular ?? '');
  const [cbu, setCbu] = useState(actual?.banco?.cbu ?? '');
  const [alias, setAlias] = useState(actual?.banco?.alias ?? '');
  if (!puede) {
    return (
      <View style={{ gap: espacio[2] }}>
        <Texto variante="enfasis">Datos bancarios</Texto>
        <Aviso tono="info" texto={actual?.banco_cargado ? 'Cargados. Tu rol no los puede ver ni modificar.' : 'Todavía no están cargados. Tu rol no los puede ver ni modificar.'} />
      </View>
    );
  }
  const errCbu = cbu && !cbuValido(cbu) ? 'El CBU no es válido: revisá los 22 dígitos' : null;
  const errAlias = alias && !aliasValido(alias) ? 'Entre 6 y 20 letras, números, puntos o guiones' : null;
  const valido = titular.trim().length >= 2 && (cbu.trim() !== '' || alias.trim() !== '') && !errCbu && !errAlias;
  const cambio = titular.trim() !== (actual?.banco?.titular ?? '') || soloDigitos(cbu) !== (actual?.banco?.cbu ?? '') || alias.trim() !== (actual?.banco?.alias ?? '');
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="enfasis">Datos bancarios</Texto>
      <Texto variante="nota" tono="secundario">Cuenta donde Tuki transfiere las liquidaciones. Hace falta el CBU, el alias o ambos. Solo se liquidan comercios aprobados con estos datos.</Texto>
      <Grilla>
        <Campo etiqueta="Titular de la cuenta" valor={titular} onCambio={setTitular} maxLength={120} />
        <Campo etiqueta="CBU (22 dígitos)" valor={cbu} onCambio={setCbu} teclado="number-pad" maxLength={26} error={errCbu} />
        <Campo etiqueta="Alias" valor={alias} onCambio={setAlias} autoCapitalize="none" maxLength={20} error={errAlias} />
      </Grilla>
      {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
      {guardar.isSuccess && !cambio ? <Aviso tono="ok" texto="Datos bancarios guardados." /> : null}
      <Boton texto={cambio ? 'Guardar datos bancarios' : 'Sin cambios para guardar'} ancho deshabilitado={!valido || !cambio} cargando={guardar.isPending} onPress={() => guardar.mutate({ titular: titular.trim(), cbu, alias: alias.trim() })} />
      <Texto variante="nota" tono="terciario">Los datos bancarios son sensibles: solo los ve quien tiene este permiso y cada cambio queda en Auditoría.</Texto>
    </View>
  );
}

// Equipo del local: personas con su rol, invitaciones y códigos de acceso. Lo usan el encargado (todo) y Atención Tuki desde el panel (ver y dar acceso).
import { useState } from 'react';
import { View } from 'react-native';
import { Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { copiarTexto } from '@tuki/core/src/ui/compartir';
import { useCambiarRol, useEquipoAdmin, useEquipoComercio, useInvitarEquipo, useQuitarMiembro, useRevocarInvitacion } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { DESCRIPCION_ROL, ETIQUETA_ROL, MAX_EQUIPO, esUnicoEncargado, nombreMiembro, venceTexto, type MiembroEquipo, type RolLocal } from '@tuki/core/src/domain/equipo';

export function PanelEquipo({ localId, modo, puedeDarAcceso = true }: { localId: string; modo: 'comercio' | 'admin'; puedeDarAcceso?: boolean }) {
  const { c } = useTema();
  const admin = modo === 'admin';
  const qComercio = useEquipoComercio(localId, !admin);
  const qAdmin = useEquipoAdmin(admin ? localId : null);
  const q = admin ? qAdmin : qComercio;
  const invitar = useInvitarEquipo();
  const revocar = useRevocarInvitacion();
  const cambiar = useCambiarRol();
  const quitar = useQuitarMiembro();
  const [codigo, setCodigo] = useState<{ valor: string; rol: RolLocal } | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);

  if (q.isLoading) return <EstadoCarga etiqueta="Cargando el equipo" />;
  if (q.error || !q.data) return <EstadoError error={q.error} onReintentar={() => q.refetch()} />;
  const { miembros, invitaciones } = q.data;
  const lleno = miembros.length >= MAX_EQUIPO;
  const error = invitar.error ?? revocar.error ?? cambiar.error ?? quitar.error;
  const generar = (rol: RolLocal) => invitar.mutate({ local: localId, admin: admin ? { rol } : undefined }, { onSuccess: (valor) => { setCodigo({ valor, rol }); setCopiado(null); } });

  return (
    <View style={{ gap: espacio[2] }}>
      <Seccion titulo={`Personas · ${miembros.length} de ${MAX_EQUIPO}`}>
        {miembros.length === 0 ? <Texto variante="cuerpo" tono="secundario">Todavía no hay nadie vinculado a este local.</Texto> : null}
        <View style={{ gap: espacio[3] }}>
          {miembros.map((m) => <TarjetaMiembro key={m.usuario} m={m} miembros={miembros} soloLectura={admin} confirmando={confirmar === m.usuario} onConfirmar={(v) => setConfirmar(v ? m.usuario : null)}
            ocupado={cambiar.isPending || quitar.isPending}
            onRol={(rol) => cambiar.mutate({ local: localId, usuario: m.usuario, rol })}
            onQuitar={() => quitar.mutate({ local: localId, usuario: m.usuario }, { onSuccess: () => setConfirmar(null) })} />)}
        </View>
        <View style={{ gap: espacio[1], paddingTop: espacio[2] }}>
          <Texto variante="nota" tono="terciario">Encargado: {DESCRIPCION_ROL.encargado}</Texto>
          <Texto variante="nota" tono="terciario">Staff: {DESCRIPCION_ROL.staff}</Texto>
        </View>
      </Seccion>

      {puedeDarAcceso ? (
        <Seccion titulo="Dar acceso a alguien">
          <Texto variante="cuerpo" tono="secundario">Generás un código y se lo pasás a la persona. Lo escribe en Tuki, en Cuenta → Vincular con un código. Sirve una sola vez.</Texto>
          {codigo ? (
            <View accessibilityLiveRegion="polite" style={{ borderWidth: 1, borderColor: c.lineaFuerte, borderRadius: radio.lg, padding: espacio[4], gap: espacio[2], backgroundColor: c.superficie }}>
              <Texto variante="nota" tono="secundario">Código de {ETIQUETA_ROL[codigo.rol].toLowerCase()}</Texto>
              <Texto variante="display" tabular accessibilityLabel={`Código ${codigo.valor.replace('-', ' ').split('').join(' ')}`}>{codigo.valor}</Texto>
              <Aviso tono="alerta" texto={`Anotalo o copialo ahora: no lo vas a poder ver de nuevo. Vale ${admin ? 14 : 7} días y se usa una sola vez.`} />
              {copiado ? <Aviso tono="ok" texto={copiado} /> : null}
              <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
                <Boton texto="Copiar código" variante="secundario" onPress={async () => { const r = await copiarTexto(codigo.valor); setCopiado(r === 'copiado' ? 'Código copiado.' : r === 'compartido' ? 'Listo.' : 'No pudimos copiarlo: anotalo a mano.'); }} />
                <Boton texto="Listo, ya lo anoté" variante="fantasma" onPress={() => setCodigo(null)} />
              </View>
            </View>
          ) : (
            <View style={{ gap: espacio[2] }}>
              {lleno ? <Aviso texto={`El equipo ya tiene ${MAX_EQUIPO} personas.`} /> : null}
              {admin ? <Boton texto="Generar código de encargado" ancho cargando={invitar.isPending} deshabilitado={lleno} onPress={() => generar('encargado')} /> : null}
              <Boton texto="Generar código de staff" variante={admin ? 'secundario' : 'primario'} ancho cargando={invitar.isPending} deshabilitado={lleno} onPress={() => generar('staff')} />
            </View>
          )}
        </Seccion>
      ) : null}

      {invitaciones.length > 0 ? (
        <Seccion titulo={`Invitaciones sin usar · ${invitaciones.length}`}>
          <Grupo>
            {invitaciones.map((i) => (
              <Fila key={i.ref} icono="llave" titulo={`Código de ${ETIQUETA_ROL[i.rol].toLowerCase()}`} detalle={venceTexto(i.vence)}
                derecha={puedeDarAcceso ? <Boton texto="Anular" variante="fantasma" cargando={revocar.isPending} onPress={() => revocar.mutate({ local: localId, ref: i.ref, admin })} /> : undefined} />
            ))}
          </Grupo>
        </Seccion>
      ) : null}
      {error ? <Aviso tono="error" texto={mensajeDeError(error)} /> : null}
    </View>
  );
}

function TarjetaMiembro({ m, miembros, soloLectura, confirmando, onConfirmar, ocupado, onRol, onQuitar }: {
  m: MiembroEquipo; miembros: MiembroEquipo[]; soloLectura: boolean; confirmando: boolean; onConfirmar: (v: boolean) => void; ocupado: boolean; onRol: (r: RolLocal) => void; onQuitar: () => void;
}) {
  const { c } = useTema();
  const unico = esUnicoEncargado(miembros, m);
  return (
    <View style={{ borderWidth: 1, borderColor: c.linea, borderRadius: radio.lg, padding: espacio[4], gap: espacio[2], backgroundColor: c.superficie }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio[2] }}>
        <Texto variante="enfasis" style={{ flex: 1 }}>{nombreMiembro(m)}</Texto>
        <Insignia texto={ETIQUETA_ROL[m.rol]} tono={m.rol === 'encargado' ? 'marca' : 'neutro'} />
      </View>
      {soloLectura ? null : confirmando ? (
        <View style={{ gap: espacio[2] }}>
          <Aviso tono="alerta" texto={m.es_yo ? 'Vas a salir de este local y dejás de ver sus pedidos.' : 'Esta persona deja de ver los pedidos de este local.'} />
          <Boton texto={m.es_yo ? 'Sí, salir' : 'Sí, sacar del equipo'} variante="secundario" cargando={ocupado} onPress={onQuitar} />
          <Boton texto="No" variante="fantasma" onPress={() => onConfirmar(false)} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
          {m.rol === 'staff' ? <Boton texto="Hacer encargado" variante="secundario" cargando={ocupado} onPress={() => onRol('encargado')} /> : null}
          {m.rol === 'encargado' && !unico ? <Boton texto="Pasar a staff" variante="secundario" cargando={ocupado} onPress={() => onRol('staff')} /> : null}
          {!unico ? <Boton texto={m.es_yo ? 'Salir del equipo' : 'Sacar del equipo'} variante="fantasma" onPress={() => onConfirmar(true)} /> : <Texto variante="nota" tono="terciario">Es el único encargado: para cambiarlo, primero nombrá a otra persona.</Texto>}
        </View>
      )}
    </View>
  );
}

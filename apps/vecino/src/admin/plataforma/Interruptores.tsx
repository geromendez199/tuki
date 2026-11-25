// Interruptores: apagan o prenden funciones al instante, sin publicar una versión nueva. Los que no tienen efecto real se marcan.
import { useState } from 'react';
import { View } from 'react-native';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useAdminLocales, useFlagExcepcion, useFlagSet, useFlags } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { FLAGS_CON_EFECTO, type Flag } from '@tuki/core/src/domain/plataforma';
import { Bloque, Panel } from '../Panel';

export function Interruptores() {
  const q = useFlags(true);
  return (
    <View style={{ gap: espacio[4] }}>
      <Texto variante="nota" tono="secundario">Los cambios rigen en el momento para todos los clientes. Cada cambio queda en Auditoría.</Texto>
      {q.isLoading ? <EstadoCarga etiqueta="Cargando interruptores" /> : null}
      {q.error ? <Aviso tono="error" texto={mensajeDeError(q.error)} /> : null}
      {(q.data ?? []).map((f) => <FilaFlag key={f.clave} flag={f} />)}
    </View>
  );
}

function FilaFlag({ flag }: { flag: Flag }) {
  const { c } = useTema();
  const set = useFlagSet();
  const [confirmando, setConfirmando] = useState(false);
  const efecto = FLAGS_CON_EFECTO[flag.clave];
  return (
    <Bloque>
      <Panel titulo={efecto?.texto ?? flag.clave} bajada={flag.descripcion} ancho={700}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], flexWrap: 'wrap' }}>
          <Insignia texto={flag.activo ? 'Activo' : 'Apagado'} tono={flag.activo ? 'ok' : 'error'} />
          {!efecto ? <Insignia texto="Sin efecto todavía" tono="neutro" /> : null}
          {flag.corte ? <Texto variante="micro" tono="secundario">Interruptor de corte</Texto> : null}
        </View>
        {efecto?.aviso ? <Texto variante="nota" tono="secundario">{efecto.aviso}</Texto> : null}
        {!efecto ? <Texto variante="nota" tono="secundario">Este interruptor existe pero ninguna parte de la app lo consulta todavía: cambiarlo no hace nada.</Texto> : null}
        {set.isError ? <Aviso tono="error" texto={mensajeDeError(set.error)} /> : null}
        {efecto ? (
          <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
            {!flag.activo ? <Boton texto="Activar" variante="secundario" cargando={set.isPending} onPress={() => set.mutate({ clave: flag.clave, activo: true })} /> : null}
            {flag.activo && !confirmando ? <Boton texto="Apagar" variante="peligro" onPress={() => setConfirmando(true)} /> : null}
            {flag.activo && confirmando ? (
              <>
                <Boton texto="Sí, apagar ahora" variante="peligro" cargando={set.isPending} onPress={() => set.mutate({ clave: flag.clave, activo: false }, { onSuccess: () => setConfirmando(false) })} />
                <Boton texto="Cancelar" variante="fantasma" onPress={() => setConfirmando(false)} />
              </>
            ) : null}
          </View>
        ) : null}
        {efecto ? <Excepciones flag={flag} color={c.linea} /> : null}
      </Panel>
    </Bloque>
  );
}

function Excepciones({ flag, color }: { flag: Flag; color: string }) {
  const exc = useFlagExcepcion();
  const [texto, setTexto] = useState('');
  const q = useAdminLocales(texto.trim(), 0, texto.trim().length >= 2);
  const resultados = (q.data ?? []).slice(0, 4);
  return (
    <View style={{ gap: espacio[2], borderTopWidth: 1, borderColor: color, paddingTop: espacio[3] }}>
      <Texto variante="etiqueta">Excepciones por comercio</Texto>
      {flag.excepciones.length === 0 ? <Texto variante="nota" tono="terciario">Ningún comercio se aparta del valor general.</Texto> : null}
      {flag.excepciones.map((e) => (
        <View key={e.comercio} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], flexWrap: 'wrap' }}>
          <Texto variante="cuerpo" style={{ flex: 1 }}>{e.nombre ?? e.comercio}</Texto>
          <Insignia texto={e.activo ? 'Permitido' : 'Bloqueado'} tono={e.activo ? 'ok' : 'error'} />
          <Boton texto="Quitar" variante="fantasma" onPress={() => exc.mutate({ clave: flag.clave, comercio: e.comercio, activo: null })} />
        </View>
      ))}
      <Campo etiqueta="Agregar una excepción" valor={texto} onCambio={setTexto} placeholder="Buscá un comercio" autoCapitalize="none" />
      {resultados.length > 0 ? (
        <GrupoChips etiqueta="Resultados de la búsqueda">
          {resultados.flatMap((l) => [
            <Chip key={`${l.id}-s`} texto={`Permitir en ${l.nombre}`} seleccionado={false} onPress={() => { exc.mutate({ clave: flag.clave, comercio: l.id, activo: true }); setTexto(''); }} />,
            <Chip key={`${l.id}-n`} texto={`Bloquear en ${l.nombre}`} seleccionado={false} onPress={() => { exc.mutate({ clave: flag.clave, comercio: l.id, activo: false }); setTexto(''); }} />,
          ])}
        </GrupoChips>
      ) : null}
      {exc.isError ? <Aviso tono="error" texto={mensajeDeError(exc.error)} /> : null}
    </View>
  );
}

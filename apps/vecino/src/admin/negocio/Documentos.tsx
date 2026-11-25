// Documentación del comercio: archivos privados (constancia, DNI, habilitación). Se abren con una dirección que vence a los 60 segundos.
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { urlDocumento } from '@tuki/core/src/backend/api';
import { useDocumentos, usePermisosAdmin, useSubirDocumento } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { errorDeArchivo, ETIQUETA_DOCUMENTO, pesoLegible, type TipoDocumento } from '@tuki/core/src/domain/finanzas';
import type { Local } from '@tuki/core/src/domain/types';
import { SelectorArchivo } from './SelectorArchivo';

export function Documentos({ local }: { local: Local }) {
  const q = useDocumentos(local.id);
  const subir = useSubirDocumento(local.id);
  const puede = tienePermiso(usePermisosAdmin().data, 'merchants.approve');
  const [tipo, setTipo] = useState<TipoDocumento>('constancia_inscripcion');
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [errorAbrir, setErrorAbrir] = useState<string | null>(null);
  const abrir = async (path: string) => {
    setErrorAbrir(null);
    try {
      const url = await urlDocumento(path);
      if (Platform.OS === 'web') window.open(url, '_blank', 'noopener');
    } catch (e) {
      setErrorAbrir(mensajeDeError(e));
    }
  };
  return (
    <View style={{ gap: espacio[3] }}>
      <Texto variante="enfasis">Documentación</Texto>
      <Texto variante="nota" tono="secundario">Archivos privados: solo los ve quien puede aprobar comercios. No se pueden borrar desde acá.</Texto>
      {q.isLoading ? <EstadoCarga filas={1} etiqueta="Cargando documentos" /> : null}
      {q.error ? <Aviso tono="error" texto={mensajeDeError(q.error)} /> : null}
      {q.data && q.data.length === 0 ? <Texto variante="nota" tono="terciario">Todavía no hay documentos cargados.</Texto> : null}
      {(q.data ?? []).map((d) => (
        <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 180 }}>
            <Texto variante="cuerpo" numberOfLines={1}>{d.nombre}</Texto>
            <Texto variante="nota" tono="secundario">{ETIQUETA_DOCUMENTO[d.tipo]} · {new Date(d.creado).toLocaleDateString('es-AR')}{d.tamano ? ` · ${pesoLegible(d.tamano)}` : ''}</Texto>
          </View>
          {puede ? <Boton texto="Abrir" variante="secundario" onPress={() => abrir(d.path)} /> : null}
        </View>
      ))}
      {errorAbrir ? <Aviso tono="error" texto={errorAbrir} /> : null}
      {puede ? (
        <View style={{ gap: espacio[2] }}>
          <GrupoChips etiqueta="Tipo de documento a subir">
            {(Object.keys(ETIQUETA_DOCUMENTO) as TipoDocumento[]).map((t) => <Chip key={t} texto={ETIQUETA_DOCUMENTO[t]} seleccionado={tipo === t} onPress={() => setTipo(t)} />)}
          </GrupoChips>
          <SelectorArchivo
            deshabilitado={subir.isPending}
            onElegir={(a) => {
              const e = errorDeArchivo(a);
              setErrorArchivo(e);
              if (!e) subir.mutate({ tipo, archivo: a });
            }}
          />
          {subir.isPending ? <Texto variante="nota" tono="secundario">Subiendo…</Texto> : null}
          {errorArchivo ? <Aviso tono="error" texto={errorArchivo} /> : null}
          {subir.isError ? <Aviso tono="error" texto={mensajeDeError(subir.error)} /> : null}
          {subir.isSuccess ? <Aviso tono="ok" texto="Documento cargado." /> : null}
        </View>
      ) : (
        <Aviso tono="info" texto="Tu rol no puede abrir ni cargar documentación." />
      )}
    </View>
  );
}

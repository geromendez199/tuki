import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { FormularioDeAlta } from '@tuki/core/src/ui/FormularioAlta';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useMisAltas } from '@tuki/core/src/backend/consultas';
import type { EstadoAlta } from '@tuki/core/src/domain/alta';

const ESTADO_TEXTO: Record<EstadoAlta, string> = {
  pendiente: 'Pendiente de revisión',
  documentos_recibidos: 'Documentación recibida',
  verificada: 'Verificada',
  rechazada: 'Rechazada',
};

export default function MiNegocio() {
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <PuertaSesion barra={<BarraSuperior titulo="Mi negocio" onVolver={volver} />} que="tu negocio">
      <Panel volver={volver} />
    </PuertaSesion>
  );
}

function Panel({ volver }: { volver: () => void }) {
  const altas = useMisAltas();
  const [nueva, setNueva] = useState(false);

  if (nueva) return <FormularioDeAlta volver={() => setNueva(false)} />;

  return (
    <Pantalla barra={<BarraSuperior titulo="Mi negocio" onVolver={volver} />}>
      <Encabezado titulo="Mi negocio" bajada="Pedí el alta de tu local. Nada se publica hasta verificar que sos el titular." />

      {altas.isLoading ? <EstadoCarga etiqueta="Cargando tus solicitudes" /> : null}
      {altas.error && !altas.data ? <EstadoError error={altas.error} onReintentar={() => altas.refetch()} /> : null}

      {altas.data && altas.data.length > 0 ? (
        <Seccion titulo="Tus solicitudes">
          <Grupo>
            {altas.data.map((s) => (
              <Fila
                key={s.id}
                icono="tienda"
                titulo={s.nombreComercial}
                detalle={`${s.codigo} · ${ESTADO_TEXTO[s.estado]}`}
                etiquetaAccesible={`${s.nombreComercial}, solicitud ${s.codigo}: ${ESTADO_TEXTO[s.estado]}`}
              />
            ))}
          </Grupo>
          <Texto variante="nota" tono="secundario">
            Cuando verifiquemos la titularidad, tu local se habilita en Tuki. Desde acá todavía no podés editar carta ni horarios: eso se hace desde la app comercio, una vez habilitado.
          </Texto>
        </Seccion>
      ) : null}

      {altas.data && altas.data.length === 0 ? (
        <EstadoVacio
          icono="tienda"
          titulo="Todavía no pediste el alta"
          texto="Son unos minutos: rubro, barrio, horarios y quién es el titular."
        />
      ) : null}

      <View style={{ paddingTop: espacio[4] }}>
        <Boton texto="Pedir alta de un comercio" ancho onPress={() => setNueva(true)} />
      </View>
    </Pantalla>
  );
}

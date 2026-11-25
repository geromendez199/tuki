import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PieLegal } from '@tuki/core/src/ui/PieLegal';
import { espacio } from '@tuki/core/src/ui/tokens';
import { ACTUALIZADO, DOCUMENTOS, faltanDatos, type DocLegal } from '@tuki/core/src/domain/legal';

export default function DocumentoLegal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const d = DOCUMENTOS[doc as DocLegal];
  if (!d) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Información legal" onVolver={volver} />}>
        <EstadoVacio icono="info" titulo="No encontramos ese documento" texto="Probá con Términos, Privacidad o Seguridad desde el pie de la página." />
      </Pantalla>
    );
  }
  return (
    <Pantalla barra={<BarraSuperior titulo={d.titulo} onVolver={volver} />}>
      <View style={{ paddingTop: espacio[5], gap: espacio[2] }}>
        <Texto variante="titulo">{d.titulo}</Texto>
        <Texto variante="cuerpo" tono="secundario">{d.resumen}</Texto>
        <Texto variante="nota" tono="terciario">Actualizado el {ACTUALIZADO}</Texto>
      </View>
      {faltanDatos(d) ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso tono="alerta" texto="Faltan los datos del titular de Tuki (razón social, CUIT, domicilio y email), marcados [COMPLETAR]." />
        </View>
      ) : null}
      {d.secciones.map((s) => (
        <Seccion key={s.titulo} titulo={s.titulo}>
          {s.parrafos.map((p, i) => (
            <Texto key={i} variante="cuerpo">{p}</Texto>
          ))}
        </Seccion>
      ))}
      <PieLegal />
    </Pantalla>
  );
}

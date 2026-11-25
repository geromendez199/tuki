import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Pie } from '@tuki/core/src/ui/Estructura';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { tactil } from '@tuki/core/src/ui/tactil';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useCanjearInvitacion } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';

export default function Vincular() {
  const router = useRouter();
  const canjear = useCanjearInvitacion();
  const [codigo, setCodigo] = useState('');
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/comercio'));
  const limpio = codigo.replace(/[^A-Za-z0-9]/g, '');
  const barra = <BarraSuperior titulo="Vincular con un código" onVolver={volver} />;

  return (
    <PuertaSesion barra={barra} que="esta sección">
      <Pantalla
        barra={barra}
        pie={
          canjear.isSuccess ? (
            <Pie>
              <Boton texto="Ir a los pedidos" ancho onPress={() => router.replace('/comercio')} />
            </Pie>
          ) : (
            <Pie>
              <Boton
                texto="Vincular"
                ancho
                deshabilitado={limpio.length < 8}
                cargando={canjear.isPending}
                onPress={() => canjear.mutate(limpio, { onSuccess: () => tactil.exito(), onError: () => tactil.error() })}
              />
            </Pie>
          )
        }
      >
        <View style={{ paddingTop: espacio[6], gap: espacio[4] }}>
          <Texto variante="cuerpo" tono="secundario">
            Tuki te da un código para cada local. Con él, esta cuenta puede ver y atender los pedidos de ese local.
          </Texto>
          <Campo
            etiqueta="Código"
            valor={codigo}
            onCambio={(t) => setCodigo(t.toUpperCase())}
            placeholder="Ej.: ATJW IEYG G8BG"
            autoCapitalize="characters"
            maxLength={20}
            icono="llave"
            onEnviar={() => limpio.length >= 8 && canjear.mutate(limpio)}
          />
          {canjear.isError ? <Aviso tono="error" texto={mensajeDeError(canjear.error)} /> : null}
          {canjear.isSuccess ? (
            <Aviso
              tono="ok"
              titulo="Listo"
              texto={canjear.data.tipo === 'local' ? `Ya atendés ${canjear.data.nombre} desde esta cuenta.` : 'Tu cuenta quedó vinculada a Atención Tuki.'}
            />
          ) : null}
        </View>
      </Pantalla>
    </PuertaSesion>
  );
}

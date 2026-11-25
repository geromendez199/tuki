import React from 'react';
import { useRouter } from 'expo-router';
import { BarraSuperior } from '@tuki/core/src/ui/Estructura';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { FormularioDeAlta } from '@tuki/core/src/ui/FormularioAlta';

export default function Alta() {
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/comercio'));
  const barra = <BarraSuperior titulo="Dar de alta un comercio" onVolver={volver} />;
  return (
    <PuertaSesion barra={barra} que="esta sección">
      <FormularioDeAlta volver={volver} />
    </PuertaSesion>
  );
}

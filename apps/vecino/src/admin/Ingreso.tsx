import { useState } from 'react';
import { View } from 'react-native';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useCanjearInvitacion } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';

export function IngresoAtencion() {
  const [codigo, setCodigo] = useState('');
  const canjear = useCanjearInvitacion();
  return (
    <View style={{ paddingTop: espacio[5], gap: espacio[4] }}>
      <TukiLogo size={36} />
      <Texto variante="titulo">Entrar como Atención</Texto>
      <Texto variante="cuerpo" tono="secundario">
        Este panel es para el equipo de Tuki. Pedí tu código de Atención y pegalo acá.
      </Texto>
      <Campo etiqueta="Código de Atención" valor={codigo} onCambio={setCodigo} placeholder="XXXX-XXXX" autoCapitalize="characters" />
      {canjear.isError ? <Aviso tono="error" texto={mensajeDeError(canjear.error)} /> : null}
      <Boton texto="Entrar" ancho cargando={canjear.isPending} onPress={() => canjear.mutate(codigo)} />
    </View>
  );
}

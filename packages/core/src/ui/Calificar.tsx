// Calificar un pedido cerrado: comercio (obligatorio), repartidor (solo envíos) y un comentario opcional. Una vez por pedido.
import { useState } from 'react';
import { View } from 'react-native';
import { Aviso } from './Estados';
import { Boton } from './Boton';
import { Campo } from './Controles';
import { Estrellas } from './Estrellas';
import { Seccion } from './Estructura';
import { Texto } from './Texto';
import { espacio } from './tokens';
import { useCalificarPedido, useMisCalificaciones } from '../backend/consultas';
import { mensajeDeError } from '../backend/errores';
import { MAX_COMENTARIO, puedeEnviarCalificacion } from '../domain/calificaciones';
import type { Pedido } from '../domain/types';

export function Calificar({ pedido }: { pedido: Pedido }) {
  const mias = useMisCalificaciones();
  const enviar = useCalificarPedido();
  const [comercio, setComercio] = useState<number | null>(null);
  const [repartidor, setRepartidor] = useState<number | null>(null);
  const [comentario, setComentario] = useState('');
  if (mias.isLoading) return null;
  const hecha = mias.data?.find((c) => c.pedido === pedido.id);
  if (hecha || enviar.isSuccess) {
    return (
      <Seccion titulo="Tu calificación">
        <Aviso tono="ok" texto={`Gracias por calificar${hecha?.comercio ? `: ${hecha.comercio} de 5 al comercio` : ''}. Nos ayuda a mejorar.`} />
      </Seccion>
    );
  }
  const valido = puedeEnviarCalificacion(comercio, repartidor, comentario);
  return (
    <Seccion titulo="¿Cómo estuvo?">
      <View style={{ gap: espacio[4] }}>
        <Estrellas etiqueta={`El pedido de ${pedido.localNombre}`} valor={comercio} onCambio={setComercio} />
        {pedido.entrega === 'envio' ? <Estrellas etiqueta="La entrega" valor={repartidor} onCambio={setRepartidor} /> : null}
        <Campo etiqueta="Comentario (opcional)" valor={comentario} onCambio={setComentario} multilinea maxLength={MAX_COMENTARIO} ayuda="El comercio lo lee sin ver quién sos." />
        {enviar.isError ? <Aviso tono="error" texto={mensajeDeError(enviar.error)} /> : null}
        <Boton texto="Enviar calificación" ancho cargando={enviar.isPending} deshabilitado={!valido} onPress={() => comercio && enviar.mutate({ pedido: pedido.id, comercio, repartidor, comentario })} />
        <Texto variante="nota" tono="terciario">Solo podés calificar una vez por pedido.</Texto>
      </View>
    </Seccion>
  );
}

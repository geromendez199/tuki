// Cuenta con email (requisitos 002–004). Una sola identidad para todos los modos.
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Campo, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { cerrarSesion, entrarConEmail, guardarCuentaConEmail, miCuenta } from '@tuki/core/src/backend/api';
import { clienteConsultas } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { PieLegal } from '@tuki/core/src/ui/PieLegal';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { emailValido } from '@tuki/core/src/domain/alta';

function volverA(): string | undefined {
  if (Platform.OS !== 'web') return undefined;
  try {
    return `${globalThis.location.origin}/cuenta`;
  } catch {
    return undefined;
  }
}

export default function CuentaPantalla() {
  const router = useRouter();
  const { userId } = useSesion();
  const { vaciar } = useCarrito();
  const cuenta = useQuery({ queryKey: ['cuenta', userId], queryFn: miCuenta, enabled: !!userId });
  const [modo, setModo] = useState<'guardar' | 'entrar'>('guardar');
  const [email, setEmail] = useState('');
  const [intentado, setIntentado] = useState(false);
  const enviar = useMutation({
    mutationFn: () => (modo === 'guardar' ? guardarCuentaConEmail(email.trim(), volverA()) : entrarConEmail(email.trim(), volverA())),
  });
  const salir = useMutation({
    mutationFn: cerrarSesion,
    onSuccess: () => {
      clienteConsultas.clear();
      vaciar();
    },
  });
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const errorEmail = intentado && !emailValido(email) ? 'Revisá el email.' : null;

  return (
    <Pantalla barra={<BarraSuperior titulo="Tu cuenta" onVolver={volver} />}>
      <View style={{ paddingTop: espacio[5] }}>
        <TukiLogo size={32} />
      </View>
      {cuenta.isLoading || !userId ? <EstadoCarga filas={2} etiqueta="Cargando tu cuenta" /> : null}
      {cuenta.error ? <Aviso tono="error" texto={mensajeDeError(cuenta.error)} /> : null}

      {cuenta.data ? (
        <Seccion titulo="Tus datos">
          <Grupo>
            <Fila icono="lugar" titulo="Mis direcciones" detalle="Guardá tu casa o tu trabajo para pedir más rápido" onPress={() => router.push('/direcciones')} />
            <Fila icono="tarifa" titulo="Mis cupones" detalle="Los que podés usar y los que ya usaste" onPress={() => router.push('/cupones')} />
            <Fila icono="campana" titulo="Notificaciones" detalle="Avisos de tus pedidos y reclamos" onPress={() => router.push('/notificaciones')} />
          </Grupo>
        </Seccion>
      ) : null}

      {cuenta.data && !cuenta.data.anonima ? (
        <>
          <Seccion titulo="Sesión iniciada">
            <Grupo>
              <Fila icono="persona" titulo={cuenta.data.email ?? 'Cuenta con email'} detalle="Tus pedidos, turnos y favoritos quedan en esta cuenta." />
            </Grupo>
          </Seccion>
          {salir.isError ? <Aviso tono="error" texto={mensajeDeError(salir.error)} /> : null}
          <Boton texto="Cerrar sesión" variante="secundario" ancho cargando={salir.isPending} onPress={() => salir.mutate()} />
        </>
      ) : null}

      {cuenta.data && cuenta.data.anonima ? (
        <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
          <Texto variante="cuerpo" tono="secundario">
            Hoy usás Tuki sin cuenta. Con tu email podés recuperar tus pedidos en otro teléfono o computadora.
          </Texto>
          <Segmentado
            etiqueta="Qué querés hacer"
            valor={modo}
            onCambio={(v) => {
              setModo(v);
              enviar.reset();
            }}
            opciones={[
              { valor: 'guardar', texto: 'Crear mi cuenta' },
              { valor: 'entrar', texto: 'Ya tengo cuenta' },
            ]}
          />
          {enviar.isSuccess ? (
            <Aviso
              tono="ok"
              titulo="Revisá tu email"
              texto={`Te mandamos un enlace a ${email.trim()}. Abrilo en este mismo navegador para ${modo === 'guardar' ? 'confirmar tu cuenta' : 'entrar'}.`}
            />
          ) : (
            <>
              <Campo etiqueta="Email" valor={email} onCambio={setEmail} placeholder="nombre@ejemplo.com" teclado="email-address" autoCapitalize="none" autoComplete="email" error={errorEmail} />
              {modo === 'guardar' && cuenta.data.emailPendiente ? (
                <Aviso tono="info" texto={`Falta confirmar ${cuenta.data.emailPendiente}. Buscá el enlace en tu email.`} />
              ) : null}
              {enviar.isError ? <Aviso tono="error" texto={mensajeDeError(enviar.error)} /> : null}
              <Boton
                texto={modo === 'guardar' ? 'Enviar enlace para crear mi cuenta' : 'Enviar enlace para entrar'}
                ancho
                cargando={enviar.isPending}
                onPress={() => {
                  setIntentado(true);
                  if (emailValido(email)) enviar.mutate();
                }}
              />
              <Texto variante="nota" tono="terciario">
                {modo === 'guardar'
                  ? 'Lo que ya pediste sin cuenta queda guardado en tu cuenta nueva.'
                  : 'Si entrás con otra cuenta, lo que hiciste sin cuenta en este dispositivo no se pasa.'}
              </Texto>
            </>
          )}
        </View>
      ) : null}
      <PieLegal />
    </Pantalla>
  );
}

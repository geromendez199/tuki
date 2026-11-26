// Elegir una contraseña nueva. Se llega desde el enlace de "Olvidé mi contraseña": el enlace abre la sesión de la cuenta
// (Supabase la toma de la URL) y acá se guarda la contraseña nueva.
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Pantalla, BarraSuperior } from '@tuki/core/src/ui/Estructura';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { cambiarClave, miCuenta } from '@tuki/core/src/backend/api';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { useSesion } from '@tuki/core/src/backend/sesion';

/** Si el enlace llegó vencido o usado, Supabase lo indica en la URL (#error_code=otp_expired…). */
function errorDelEnlace(): string | null {
  if (Platform.OS !== 'web') return null;
  try {
    const p = new URLSearchParams(globalThis.location.hash.replace(/^#/, '') || globalThis.location.search.replace(/^\?/, ''));
    return p.get('error_code') ?? p.get('error');
  } catch {
    return null;
  }
}

export default function NuevaClave() {
  const router = useRouter();
  const { userId } = useSesion();
  const [errorEnlace] = useState(errorDelEnlace);
  const cuenta = useQuery({ queryKey: ['cuenta', userId], queryFn: miCuenta, enabled: !!userId });
  const [clave, setClave] = useState('');
  const [repetida, setRepetida] = useState('');
  const [intentado, setIntentado] = useState(false);
  const guardar = useMutation({ mutationFn: () => cambiarClave(clave) });
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/cuenta'));

  // Saca los datos de la sesión de la barra de direcciones (no quedan en el historial ni se comparten por error).
  useEffect(() => {
    if (Platform.OS === 'web' && globalThis.location.hash) globalThis.history.replaceState(null, '', globalThis.location.pathname);
  }, []);

  const errorClave = intentado && clave.length < 8 ? 'Elegí una contraseña de 8 caracteres o más.' : null;
  const errorRepetida = intentado && !errorClave && repetida !== clave ? 'Las dos contraseñas no coinciden.' : null;
  const confirmar = () => {
    setIntentado(true);
    if (clave.length >= 8 && clave === repetida) guardar.mutate();
  };

  const sinCuenta = !!cuenta.data?.anonima;
  return (
    <Pantalla barra={<BarraSuperior titulo="Contraseña nueva" onVolver={volver} />}>
      <View style={{ gap: espacio[4], paddingTop: espacio[5] }}>
        {!userId || cuenta.isLoading ? <EstadoCarga filas={2} etiqueta="Abriendo tu cuenta" /> : null}
        {errorEnlace || sinCuenta ? (
          <>
            <Aviso
              tono="alerta"
              titulo="El enlace no sirve"
              texto="Venció o ya se usó. Los enlaces para cambiar la contraseña duran una hora y sirven una sola vez. Pedí uno nuevo."
            />
            <Boton texto="Pedir un enlace nuevo" ancho onPress={() => router.replace('/cuenta')} />
          </>
        ) : guardar.isSuccess ? (
          <>
            <Aviso tono="ok" titulo="Listo" texto="Guardamos tu contraseña nueva. Ya podés usarla para entrar." />
            <Boton texto="Ir a mi cuenta" ancho onPress={() => router.replace('/cuenta')} />
          </>
        ) : cuenta.data ? (
          <>
            <Texto variante="cuerpo" tono="secundario">Elegí la contraseña nueva para {cuenta.data.email}.</Texto>
            <Campo etiqueta="Contraseña nueva" valor={clave} onCambio={setClave} secreto autoCapitalize="none" autoComplete="new-password" ayuda="8 caracteres o más." error={errorClave} />
            <Campo etiqueta="Repetila" valor={repetida} onCambio={setRepetida} secreto autoCapitalize="none" autoComplete="new-password" error={errorRepetida} onEnviar={confirmar} />
            {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
            <Boton texto="Guardar contraseña" ancho cargando={guardar.isPending} onPress={confirmar} />
          </>
        ) : null}
      </View>
    </Pantalla>
  );
}

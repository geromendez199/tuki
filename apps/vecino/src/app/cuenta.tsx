// Cuenta (requisitos 002–004). Una sola identidad para todos los modos.
// Crear cuenta: nombre, apellido, celular, email y contraseña (lo que piden PedidosYa, Rappi y Uber Eats; ver docs/REGISTRO.md).
// La sesión sin cuenta se convierte en cuenta: lo que ya se pidió desde este dispositivo queda en la cuenta nueva.
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Campo, Casilla, Segmentado } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { cerrarSesion, crearCuentaConClave, entrarConClave, entrarConEmail, miCuenta, miPerfil, pedirRecuperacion } from '@tuki/core/src/backend/api';
import { clienteConsultas } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { PieLegal } from '@tuki/core/src/ui/PieLegal';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { Avatar } from '@tuki/core/src/ui/Avatar';
import { Icon } from '@tuki/core/src/ui/Icon';
import { useTema } from '@tuki/core/src/ui/tema';
import { formularioCuenta, type DatosCuenta } from '@tuki/core/src/domain/cuenta';

function volverA(ruta = '/cuenta'): string | undefined {
  if (Platform.OS !== 'web') return undefined;
  try {
    return `${globalThis.location.origin}${ruta}`;
  } catch {
    return undefined;
  }
}

const VACIO: DatosCuenta = { nombre: '', apellido: '', telefono: '', email: '', clave: '', acepta: false };

export default function CuentaPantalla() {
  const router = useRouter();
  const { c } = useTema();
  const { userId } = useSesion();
  const { vaciar } = useCarrito();
  const cuenta = useQuery({ queryKey: ['cuenta', userId], queryFn: miCuenta, enabled: !!userId });
  const perfil = useQuery({ queryKey: ['perfil', userId], queryFn: miPerfil, enabled: !!userId });
  const [modo, setModo] = useState<'crear' | 'entrar'>('crear');
  const [datos, setDatos] = useState<DatosCuenta>(VACIO);
  const [conEnlace, setConEnlace] = useState(false);
  // Olvidé mi contraseña: solo pide el email.
  const [recuperar, setRecuperar] = useState(false);
  const [intentado, setIntentado] = useState(false);
  const cambiar = (parcial: Partial<DatosCuenta>) => setDatos((d) => ({ ...d, ...parcial }));
  const modoFormulario = modo === 'crear' ? 'crear' : conEnlace || recuperar ? 'enlace' : 'entrar';
  const errores = intentado ? formularioCuenta(datos, modoFormulario) : {};
  const hayErrores = Object.keys(formularioCuenta(datos, modoFormulario)).length > 0;

  const enviar = useMutation({
    mutationFn: async (): Promise<'lista' | 'confirmar' | 'enlace' | 'entro' | 'recuperar'> => {
      const email = datos.email.trim();
      if (modo === 'crear') {
        return crearCuentaConClave(email, datos.clave, volverA(), { nombre: datos.nombre, apellido: datos.apellido, telefono: datos.telefono }, datos.acepta);
      }
      if (recuperar) {
        await pedirRecuperacion(email, volverA('/nueva-clave'));
        return 'recuperar';
      }
      if (conEnlace) {
        await entrarConEmail(email, volverA());
        return 'enlace';
      }
      await entrarConClave(email, datos.clave);
      return 'entro';
    },
    onSuccess: (r) => {
      if (r === 'lista' || r === 'entro') {
        clienteConsultas.invalidateQueries();
        setDatos(VACIO);
        setIntentado(false);
      }
    },
  });
  const salir = useMutation({
    mutationFn: cerrarSesion,
    onSuccess: () => {
      clienteConsultas.clear();
      vaciar();
    },
  });
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const confirmar = () => {
    setIntentado(true);
    if (!hayErrores) enviar.mutate();
  };

  return (
    <Pantalla barra={<BarraSuperior titulo="Tu cuenta" onVolver={volver} />}>
      <View style={{ paddingTop: espacio[5] }}>
        <TukiLogo size={32} />
      </View>
      {cuenta.isLoading || !userId ? <EstadoCarga filas={2} etiqueta="Cargando tu cuenta" /> : null}
      {cuenta.error ? <Aviso tono="error" texto={mensajeDeError(cuenta.error)} /> : null}

      {cuenta.data && !cuenta.data.anonima ? (
        <>
          <Seccion titulo="Tu perfil">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${perfil.data ? `${perfil.data.nombre} ${perfil.data.apellido}` : 'Tu perfil'}. Editar perfil`}
              onPress={() => router.push('/perfil')}
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: 72 }, pressed && { opacity: 0.8 }]}
            >
              <Avatar foto={perfil.data?.fotoUrl} nombre={perfil.data?.nombre} apellido={perfil.data?.apellido} tamano={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <Texto variante="enfasis" numberOfLines={1}>{perfil.data ? `${perfil.data.nombre} ${perfil.data.apellido}` : 'Completá tu perfil'}</Texto>
                <Texto variante="nota" tono="secundario" numberOfLines={1}>{cuenta.data.email ?? 'Cuenta con email'}</Texto>
                <Texto variante="nota" tono="marca">Editar perfil</Texto>
              </View>
              <Icon name="flecha" size={20} color={c.texto3} />
            </Pressable>
          </Seccion>
          {enviar.data === 'lista' || enviar.data === 'entro' ? (
            <Aviso tono="ok" texto={enviar.data === 'lista' ? 'Listo, creaste tu cuenta. Tus pedidos y favoritos quedan guardados en ella.' : 'Entraste a tu cuenta.'} />
          ) : null}
          {salir.isError ? <Aviso tono="error" texto={mensajeDeError(salir.error)} /> : null}
          <Boton texto="Cerrar sesión" variante="secundario" ancho cargando={salir.isPending} onPress={() => salir.mutate()} />
        </>
      ) : null}

      {cuenta.data && cuenta.data.anonima ? (
        <View style={{ gap: espacio[4], paddingTop: espacio[4] }}>
          <Texto variante="cuerpo" tono="secundario">
            Hoy usás Tuki sin cuenta. Con una cuenta podés ver tus pedidos en otro teléfono o computadora.
          </Texto>
          <Segmentado
            etiqueta="Qué querés hacer"
            valor={modo}
            onCambio={(v) => {
              setModo(v);
              setRecuperar(false);
              setIntentado(false);
              enviar.reset();
            }}
            opciones={[
              { valor: 'crear', texto: 'Crear mi cuenta' },
              { valor: 'entrar', texto: 'Ya tengo cuenta' },
            ]}
          />
          {enviar.data === 'recuperar' ? (
            <Aviso
              tono="ok"
              titulo="Revisá tu email"
              texto={`Si ${datos.email.trim()} tiene cuenta en Tuki, te llega un enlace para elegir una contraseña nueva. Si no lo ves en unos minutos, mirá en spam.`}
            />
          ) : enviar.data === 'confirmar' || enviar.data === 'enlace' ? (
            <Aviso
              tono="ok"
              titulo="Revisá tu email"
              texto={`Te mandamos un enlace a ${datos.email.trim()}. Abrilo en este mismo navegador para ${enviar.data === 'confirmar' ? 'confirmar tu cuenta' : 'entrar'}.`}
            />
          ) : (
            <>
              {modo === 'crear' ? (
                <>
                  <View style={{ flexDirection: 'row', gap: espacio[3] }}>
                    <View style={{ flex: 1 }}>
                      <Campo etiqueta="Nombre" valor={datos.nombre} onCambio={(v) => cambiar({ nombre: v })} autoComplete="given-name" autoCapitalize="words" maxLength={60} error={errores.nombre} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Campo etiqueta="Apellido" valor={datos.apellido} onCambio={(v) => cambiar({ apellido: v })} autoComplete="family-name" autoCapitalize="words" maxLength={60} error={errores.apellido} />
                    </View>
                  </View>
                  <Campo
                    etiqueta="Celular"
                    valor={datos.telefono}
                    onCambio={(v) => cambiar({ telefono: v })}
                    placeholder="3492 123456"
                    teclado="phone-pad"
                    autoComplete="tel"
                    maxLength={20}
                    ayuda="Con característica, sin 0 ni 15. Por ej. 3492 123456."
                    error={errores.telefono}
                  />
                </>
              ) : null}
              <Campo etiqueta="Email" valor={datos.email} onCambio={(v) => cambiar({ email: v })} placeholder="nombre@ejemplo.com" teclado="email-address" autoCapitalize="none" autoComplete="email" error={errores.email} />
              {modo === 'crear' || (!conEnlace && !recuperar) ? (
                <Campo
                  etiqueta="Contraseña"
                  valor={datos.clave}
                  onCambio={(v) => cambiar({ clave: v })}
                  secreto
                  autoCapitalize="none"
                  autoComplete={modo === 'crear' ? 'new-password' : 'current-password'}
                  ayuda={modo === 'crear' ? '8 caracteres o más.' : undefined}
                  error={errores.clave}
                  onEnviar={confirmar}
                />
              ) : null}
              {modo === 'crear' ? (
                <View style={{ gap: espacio[2] }}>
                  <Casilla texto="Acepto los términos y la política de privacidad" valor={datos.acepta} onCambio={(v) => cambiar({ acepta: v })} />
                  <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
                    <Boton texto="Leer términos" variante="secundario" onPress={() => router.push('/legal/terminos')} />
                    <Boton texto="Leer privacidad" variante="secundario" onPress={() => router.push('/legal/privacidad')} />
                  </View>
                  {errores.acepta ? <Texto variante="nota" tono="error">{errores.acepta}</Texto> : null}
                </View>
              ) : null}
              {enviar.isError ? <Aviso tono="error" texto={mensajeDeError(enviar.error)} /> : null}
              <Boton
                texto={modo === 'crear' ? 'Crear mi cuenta' : recuperar ? 'Enviarme el enlace' : conEnlace ? 'Enviar enlace para entrar' : 'Entrar'}
                ancho
                cargando={enviar.isPending}
                onPress={confirmar}
              />
              {modo === 'entrar' ? (
                <Boton
                  texto={recuperar ? 'Volver a entrar con contraseña' : 'Olvidé mi contraseña'}
                  variante="secundario"
                  ancho
                  onPress={() => {
                    setRecuperar(!recuperar);
                    setConEnlace(false);
                    setIntentado(false);
                    enviar.reset();
                  }}
                />
              ) : null}
              {modo === 'entrar' && !recuperar ? (
                <Boton
                  texto={conEnlace ? 'Entrar con contraseña' : 'Prefiero recibir un enlace por email'}
                  variante="secundario"
                  ancho
                  onPress={() => {
                    setConEnlace(!conEnlace);
                    setIntentado(false);
                    enviar.reset();
                  }}
                />
              ) : null}
              <Texto variante="nota" tono="terciario">
                {modo === 'crear'
                  ? 'Lo que ya pediste sin cuenta queda guardado en tu cuenta nueva.'
                  : 'Si entrás con otra cuenta, lo que hiciste sin cuenta en este dispositivo no se pasa.'}
              </Texto>
            </>
          )}
        </View>
      ) : null}

      {cuenta.data ? (
        <Seccion titulo="Tus datos">
          <Grupo>
            <Fila icono="lugar" titulo="Mis direcciones" detalle="Guardá tu casa o tu trabajo para pedir más rápido" onPress={() => router.push('/direcciones')} />
            <Fila icono="tarifa" titulo="Mis cupones" detalle="Los que podés usar y los que ya usaste" onPress={() => router.push('/cupones')} />
            <Fila icono="campana" titulo="Notificaciones" detalle="Avisos de tus pedidos y reclamos" onPress={() => router.push('/notificaciones')} />
          </Grupo>
        </Seccion>
      ) : null}
      <PieLegal />
    </Pantalla>
  );
}


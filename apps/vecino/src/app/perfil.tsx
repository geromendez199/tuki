// Tu perfil: foto (opcional), nombre, apellido, celular y fecha de nacimiento (opcional). El email es el de la cuenta.
// El comercio ve tu nombre y tu celular cuando reservás o consultás; la foto y la fecha no se comparten.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Campo, Casilla } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { Avatar } from '@tuki/core/src/ui/Avatar';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { espacio } from '@tuki/core/src/ui/tokens';
import { actualizarPerfil, miCuenta, miPerfil, quitarFotoPerfil, subirFotoPerfil, type Perfil } from '@tuki/core/src/backend/api';
import { clienteConsultas } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { celularValido, fechaNacimiento, mascaraFecha, textoFecha } from '@tuki/core/src/domain/cuenta';
import { elegirFotoPerfil } from '../perfil/foto';

export default function PerfilPantalla() {
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/cuenta'));
  const barra = <BarraSuperior titulo="Tu perfil" onVolver={volver} />;
  return (
    <PuertaSesion que="tu perfil" barra={barra}>
      <Contenido barra={barra} />
    </PuertaSesion>
  );
}

function Contenido({ barra }: { barra: React.ReactNode }) {
  const router = useRouter();
  const { userId } = useSesion();
  const cuenta = useQuery({ queryKey: ['cuenta', userId], queryFn: miCuenta, enabled: !!userId });
  const perfil = useQuery({ queryKey: ['perfil', userId], queryFn: miPerfil, enabled: !!userId && cuenta.data?.anonima === false });

  if (cuenta.isLoading || perfil.isLoading || (perfil.isFetching && !perfil.data)) return <Pantalla barra={barra}><EstadoCarga filas={3} etiqueta="Cargando tu perfil" /></Pantalla>;
  if (cuenta.error || perfil.error) {
    return <Pantalla barra={barra}><EstadoError error={cuenta.error ?? perfil.error} onReintentar={() => { void cuenta.refetch(); void perfil.refetch(); }} /></Pantalla>;
  }
  if (cuenta.data?.anonima) {
    return (
      <Pantalla barra={barra}>
        <EstadoVacio
          icono="persona"
          titulo="Creá tu cuenta para tener perfil"
          texto="Con tu cuenta guardás tus datos, tu foto y tus pedidos, y los ves en cualquier teléfono o computadora."
          accion={<Boton texto="Crear cuenta" ancho onPress={() => router.replace('/cuenta')} />}
        />
      </Pantalla>
    );
  }
  // key: si el perfil llega después (cuenta recién creada), el formulario arranca con esos datos.
  return <Formulario key={perfil.data ? 'con-perfil' : 'sin-perfil'} barra={barra} perfil={perfil.data ?? null} email={cuenta.data?.email ?? null} />;
}

function Formulario({ barra, perfil, email }: { barra: React.ReactNode; perfil: Perfil | null; email: string | null }) {
  const { userId } = useSesion();
  const [nombre, setNombre] = useState(perfil?.nombre ?? '');
  const [apellido, setApellido] = useState(perfil?.apellido ?? '');
  const [telefono, setTelefono] = useState((perfil?.telefono ?? '').replace(/^\+549/, ''));
  const [nacimiento, setNacimiento] = useState(textoFecha(perfil?.nacimiento));
  const [acepta, setAcepta] = useState(false);
  const [intentado, setIntentado] = useState(false);
  const nuevo = !perfil;

  const alGuardar = (p: Perfil) => clienteConsultas.setQueryData(['perfil', userId], p);
  const guardar = useMutation({
    mutationFn: () => {
      const f = fechaNacimiento(nacimiento);
      return actualizarPerfil({ nombre, apellido, telefono, nacimiento: f === 'invalida' ? null : f }, acepta);
    },
    onSuccess: alGuardar,
  });
  const foto = useMutation({
    mutationFn: async (): Promise<Perfil | null> => {
      const archivo = await elegirFotoPerfil();
      return archivo ? subirFotoPerfil(archivo) : null;
    },
    onSuccess: (p) => p && alGuardar(p),
  });
  const quitar = useMutation({ mutationFn: quitarFotoPerfil, onSuccess: alGuardar });

  // El aviso de "guardado" se va cuando se vuelve a editar.
  useEffect(() => {
    if (guardar.isSuccess) guardar.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nombre, apellido, telefono, nacimiento]);

  const fecha = fechaNacimiento(nacimiento);
  const errores = {
    nombre: nombre.trim().length < 2 ? 'Escribí tu nombre.' : null,
    apellido: apellido.trim().length < 2 ? 'Escribí tu apellido.' : null,
    telefono: !celularValido(telefono) ? 'Revisá el celular: característica y número, por ej. 3492 123456.' : null,
    nacimiento: fecha === 'invalida' ? 'Escribila como día/mes/año, por ej. 07/03/1995.' : null,
    acepta: nuevo && !acepta ? 'Para guardar tu perfil tenés que aceptar los términos.' : null,
  };
  const hayErrores = Object.values(errores).some(Boolean);
  const enviar = () => {
    setIntentado(true);
    if (!hayErrores) guardar.mutate();
  };
  // Las tres acciones actualizan la consulta 'perfil'; la pantalla muestra siempre esa versión.
  const actual = perfil;

  return (
    <Pantalla barra={barra}>
      <View style={{ alignItems: 'center', gap: espacio[3], paddingTop: espacio[5] }}>
        <Avatar foto={actual?.fotoUrl} nombre={nombre} apellido={apellido} tamano={104} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: espacio[2] }}>
          <Boton
            texto={actual?.fotoUrl ? 'Cambiar foto' : 'Agregar foto'}
            variante="secundario"
            cargando={foto.isPending}
            deshabilitado={nuevo}
            onPress={() => foto.mutate()}
          />
          {actual?.fotoUrl ? <Boton texto="Quitar" variante="fantasma" cargando={quitar.isPending} onPress={() => quitar.mutate()} /> : null}
        </View>
        {nuevo ? <Texto variante="nota" tono="secundario" style={{ textAlign: 'center' }}>Guardá tus datos y después podés sumar una foto.</Texto> : null}
        {foto.isError ? <Aviso tono="error" texto={mensajeDeError(foto.error)} /> : null}
        {quitar.isError ? <Aviso tono="error" texto={mensajeDeError(quitar.error)} /> : null}
      </View>

      <Seccion titulo="Tus datos">
        <View style={{ gap: espacio[4] }}>
          <Campo etiqueta="Nombre" valor={nombre} onCambio={setNombre} maxLength={60} autoComplete="given-name" error={intentado ? errores.nombre : null} />
          <Campo etiqueta="Apellido" valor={apellido} onCambio={setApellido} maxLength={60} autoComplete="family-name" error={intentado ? errores.apellido : null} />
          <Campo
            etiqueta="Celular"
            valor={telefono}
            onCambio={setTelefono}
            teclado="phone-pad"
            autoComplete="tel"
            placeholder="3492 123456"
            ayuda="Lo ven los negocios cuando reservás o consultás, para confirmarte."
            error={intentado ? errores.telefono : null}
          />
          <Campo
            etiqueta="Fecha de nacimiento (opcional)"
            valor={nacimiento}
            onCambio={(v) => setNacimiento(mascaraFecha(v))}
            teclado="number-pad"
            placeholder="DD/MM/AAAA"
            maxLength={10}
            autoComplete="birthdate-full"
            error={intentado ? errores.nacimiento : null}
          />
          {nuevo ? (
            <View style={{ gap: espacio[1] }}>
              <Casilla texto="Acepto los términos y la política de privacidad" valor={acepta} onCambio={setAcepta} />
              {intentado && errores.acepta ? <Texto variante="nota" tono="error">{errores.acepta}</Texto> : null}
            </View>
          ) : null}
          {guardar.isError ? <Aviso tono="error" texto={mensajeDeError(guardar.error)} /> : null}
          {guardar.isSuccess ? <Aviso tono="ok" texto="Guardamos tu perfil." /> : null}
          <Boton texto="Guardar" ancho cargando={guardar.isPending} onPress={enviar} />
        </View>
      </Seccion>

      <Seccion titulo="Cuenta">
        <Grupo>
          <Fila icono="persona" titulo="Email" detalle={email ?? 'Sin email'} />
        </Grupo>
        <Texto variante="nota" tono="secundario">
          Tu foto y tu fecha de nacimiento solo las ves vos. Para borrar tu cuenta, entrá a Ayuda → Borrar mis datos.
        </Texto>
      </Seccion>
    </Pantalla>
  );
}

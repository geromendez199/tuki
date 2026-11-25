import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, Encabezado, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { Campo, Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useMiRepartidor, useSolicitarRepartidor } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import type { Vehiculo } from '@tuki/core/src/backend/api';

const VEHICULOS: { id: Vehiculo; texto: string }[] = [
  { id: 'bicicleta', texto: 'Bicicleta' },
  { id: 'moto', texto: 'Moto' },
  { id: 'auto', texto: 'Auto' },
  { id: 'a_pie', texto: 'A pie' },
];
const ESTADO: Record<string, string> = { pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado', suspendido: 'Suspendido' };

export default function CuentaRepartidor() {
  const router = useRouter();
  const rep = useMiRepartidor();
  const solicitar = useSolicitarRepartidor();
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [vehiculo, setVehiculo] = useState<Vehiculo | null>(null);
  const [intentado, setIntentado] = useState(false);
  const puedePedir = rep.data === null || rep.data?.estado === 'rechazado';
  const errNombre = intentado && nombre.trim().length < 2 ? 'Escribí tu nombre.' : null;
  const errTel = intentado && telefono.replace(/\D/g, '').length < 6 ? 'Escribí un teléfono de contacto.' : null;
  const errVeh = intentado && !vehiculo;

  return (
    <Pantalla conTabs>
      <Encabezado titulo="Cuenta" bajada="Tu perfil de repartidor." />
      {rep.isLoading ? <EstadoCarga filas={2} /> : null}

      {rep.data ? (
        <Seccion titulo="Tu solicitud">
          <Grupo>
            <Fila icono="persona" titulo={rep.data.nombre} detalle={`${rep.data.telefono} · ${VEHICULOS.find((v) => v.id === rep.data!.vehiculo)?.texto}`} derecha={<Insignia texto={ESTADO[rep.data.estado]} tono={rep.data.estado === 'aprobado' ? 'ok' : rep.data.estado === 'pendiente' ? 'neutro' : 'alerta'} />} />
          </Grupo>
          {rep.data.motivo ? <Aviso tono="alerta" texto={`Motivo: ${rep.data.motivo}`} /> : null}
        </Seccion>
      ) : null}

      {puedePedir && !rep.isLoading ? (
        <Seccion titulo={rep.data ? 'Volver a pedir' : 'Quiero repartir'}>
          <Texto variante="cuerpo" tono="secundario">Revisamos cada solicitud a mano. Tus datos solo los ve Atención Tuki.</Texto>
          <Campo etiqueta="Nombre y apellido" valor={nombre} onCambio={setNombre} maxLength={80} autoComplete="name" error={errNombre} />
          <Campo etiqueta="Teléfono" valor={telefono} onCambio={setTelefono} maxLength={30} teclado="phone-pad" autoComplete="tel" error={errTel} />
          <Texto variante="etiqueta">Vehículo</Texto>
          <GrupoChips etiqueta="Vehículo">
            {VEHICULOS.map((v) => (
              <Chip key={v.id} texto={v.texto} seleccionado={vehiculo === v.id} onPress={() => setVehiculo(v.id)} />
            ))}
          </GrupoChips>
          {errVeh ? <Aviso tono="error" texto="Elegí cómo vas a repartir." /> : null}
          {solicitar.isError ? <Aviso tono="error" texto={mensajeDeError(solicitar.error)} /> : null}
          <Boton
            texto="Enviar solicitud"
            ancho
            cargando={solicitar.isPending}
            onPress={() => {
              setIntentado(true);
              if (nombre.trim().length >= 2 && telefono.replace(/\D/g, '').length >= 6 && vehiculo) solicitar.mutate({ nombre: nombre.trim(), telefono: telefono.trim(), vehiculo });
            }}
          />
        </Seccion>
      ) : null}

      <Seccion titulo="Tu cuenta">
        <Grupo>
          <Fila icono="llave" titulo="Tu cuenta" detalle="Email e inicio de sesión" onPress={() => router.push('/cuenta')} />
          <Fila icono="persona" titulo="Cambiar modo" detalle="Volver a Cliente o pasar a otro modo" onPress={() => router.push('/modo')} />
        </Grupo>
      </Seccion>
      <View style={{ height: espacio[4] }} />
    </Pantalla>
  );
}

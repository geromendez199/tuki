// Panel de administración de Tuki. El acceso lo valida el servidor (es_operador) en cada consulta;
// esta pantalla solo decide qué mostrar.
import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Encabezado } from '@tuki/core/src/ui/Estructura';
import { Campo } from '@tuki/core/src/ui/Controles';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useCanjearInvitacion, useMiCuenta, useResumenAdmin, useRoles } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { BarraAdmin, MenuLateral, NavAdmin, TITULOS, type Contadores, type Seccion as SeccionAdmin } from '../../admin/Shell';
import { Resumen } from '../../admin/Resumen';
import { Pedidos } from '../../admin/Pedidos';
import { Altas } from '../../admin/Altas';
import { EditorNegocios } from '../../admin/negocio/Editor';
import { Repartidores } from '../../admin/Repartidores';
import { Reclamos } from '../../admin/Reclamos';
import { Auditoria } from '../../admin/Auditoria';

export default function Administracion() {
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <PuertaSesion que="la administración" barra={<BarraSuperior titulo="Administración" onVolver={volver} />}>
      <Panel />
    </PuertaSesion>
  );
}

function Panel() {
  const roles = useRoles();
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (roles.isLoading) return <Pantalla barra={<BarraSuperior titulo="Administración" onVolver={volver} />}><EstadoCarga /></Pantalla>;
  if (!roles.data?.operador) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Administración" onVolver={volver} />}>
        <IngresoAtencion />
      </Pantalla>
    );
  }
  return <PanelAtencion />;
}

function IngresoAtencion() {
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

function PanelAtencion() {
  const router = useRouter();
  const [seccion, setSeccion] = useState<SeccionAdmin>('resumen');
  const { width } = useWindowDimensions();
  const lateral = width >= 1024;
  const resumen = useResumenAdmin(true);
  const cuenta = useMiCuenta();
  const d = resumen.data;
  const contadores: Contadores = d ? { pedidos: d.pedidos_sin_repartidor, reclamos: d.reclamos_abiertos, altas: d.altas_pendientes, repartidores: d.repartidores_pendientes } : {};
  const contenido = {
    resumen: <Resumen onIr={setSeccion} />,
    pedidos: <Pedidos />,
    comercios: <EditorNegocios />,
    altas: <Altas />,
    repartidores: <Repartidores />,
    reclamos: <Reclamos />,
    auditoria: <Auditoria />,
  }[seccion];
  return (
    <Pantalla conTabs={false} anchoMaximo={lateral ? 1240 : undefined} barra={<BarraAdmin cuenta={cuenta.data?.email ?? 'Cuenta de Atención'} onSalir={() => router.replace('/')} />}>
      <View style={{ flexDirection: lateral ? 'row' : 'column', gap: espacio[5], paddingTop: espacio[3] }}>
        {lateral ? <MenuLateral actual={seccion} onIr={setSeccion} contadores={contadores} /> : null}
        <View style={{ flex: 1, gap: espacio[4] }}>
          {!lateral ? <NavAdmin actual={seccion} onIr={setSeccion} contadores={contadores} /> : null}
          <Encabezado titulo={TITULOS[seccion]} />
          {contenido}
          <View style={{ paddingVertical: espacio[8] }}>
            <Texto variante="nota" tono="terciario">Tuki · Administración. Las decisiones quedan registradas en Auditoría.</Texto>
          </View>
        </View>
      </View>
    </Pantalla>
  );
}

// Marco común de /admin: acceso, barra, menú por permisos y encabezado. Cada módulo es su propia ruta.
// El acceso real lo valida el servidor en cada consulta; esto decide qué mostrar.
import { Slot, useRouter, usePathname } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';
import { Pantalla, BarraSuperior, Encabezado } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useMiCuenta, usePermisosAdmin, useResumenAdmin } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { tienePermiso } from '@tuki/core/src/domain/admin';
import { BarraAdmin, MenuLateral, NavAdmin, rolLegible, type Contadores } from '../../admin/Shell';
import { IngresoAtencion } from '../../admin/Ingreso';
import { moduloDe } from '../../admin/modulos';

export default function MarcoAdmin() {
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <PuertaSesion que="la administración" barra={<BarraSuperior titulo="Administración" onVolver={volver} />}>
      <Acceso />
    </PuertaSesion>
  );
}

function Acceso() {
  const permisos = usePermisosAdmin();
  const router = useRouter();
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const barra = <BarraSuperior titulo="Administración" onVolver={volver} />;
  if (permisos.isLoading) return <Pantalla barra={barra}><EstadoCarga /></Pantalla>;
  if (permisos.error) return <Pantalla barra={barra}><Aviso tono="error" texto={mensajeDeError(permisos.error)} /></Pantalla>;
  if (!permisos.data) return <Pantalla barra={barra}><IngresoAtencion /></Pantalla>;
  return <Consola />;
}

function Consola() {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const lateral = width >= 1024;
  const permisos = usePermisosAdmin().data;
  const cuenta = useMiCuenta();
  const resumen = useResumenAdmin(true);
  const d = resumen.data;
  const contadores: Contadores = d ? { pedidos: d.pedidos_sin_repartidor, support: d.reclamos_abiertos, altas: d.altas_pendientes, riders: d.repartidores_pendientes } : {};
  const modulo = moduloDe(pathname);
  const permitido = !modulo || tienePermiso(permisos, modulo.permiso);
  const menu = { actual: modulo?.id, permisos, contadores };
  return (
    <Pantalla conTabs={false} anchoMaximo={lateral ? 1240 : undefined} barra={<BarraAdmin cuenta={permisos?.nombre ?? cuenta.data?.email ?? 'Cuenta de Atención'} rol={rolLegible(permisos)} onSalir={() => router.replace('/')} />}>
      <View style={{ flexDirection: lateral ? 'row' : 'column', gap: espacio[5], paddingTop: espacio[3] }}>
        {lateral ? <MenuLateral {...menu} /> : null}
        <View style={{ flex: 1, gap: espacio[4] }}>
          {!lateral ? <NavAdmin {...menu} /> : null}
          <Encabezado titulo={modulo?.texto ?? 'Administración'} />
          {permitido ? <Slot /> : <Aviso tono="error" texto="Tu rol no tiene permiso para ver esta sección." />}
          <View style={{ paddingVertical: espacio[8] }}>
            <Texto variante="nota" tono="terciario">Tuki · Administración. Las decisiones quedan registradas en Auditoría.</Texto>
          </View>
        </View>
      </View>
    </Pantalla>
  );
}

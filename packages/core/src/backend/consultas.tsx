// Consultas con caché (React Query) y actualización en tiempo real (canales de Supabase).
import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { supabase } from './cliente';
import { aErrorTuki } from './errores';
import type { GrupoPedidosLocal } from '../domain/comercio';
import type { FranjaEditable, ModoPausa } from '../domain/horarios';
import { SesionProvider, useSesion } from './sesion';
import * as api from './api';
import type { Carrito, EstadoPedido, TipoSolucion } from '../domain/types';
import type { EstadoAlta, FormularioAlta } from '../domain/alta';

export const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      // Solo se reintenta lo que puede mejorar: falta de conexión o error del servidor.
      retry: (intentos, error) => {
        const tipo = aErrorTuki(error).tipo;
        return (tipo === 'sin_conexion' || tipo === 'servidor') && intentos < 3;
      },
      retryDelay: (n) => Math.min(1000 * 2 ** n, 8000),
    },
    mutations: { retry: 0 },
  },
});

export function ProveedorDatos({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
    return () => sub.remove();
  }, []);
  return (
    <QueryClientProvider client={clienteConsultas}>
      <SesionProvider>{children}</SesionProvider>
    </QueryClientProvider>
  );
}

// ---------------------------------------------------------------- tiempo real
interface Suscripcion {
  tabla: string;
  filtro?: string;
}

function useTiempoReal(nombre: string | null, subs: Suscripcion[], alCambiar: () => void) {
  const clave = JSON.stringify(subs);
  useEffect(() => {
    if (!nombre) return;
    const canal = supabase.channel(`${nombre}-${Math.random().toString(36).slice(2, 8)}`);
    for (const s of subs) {
      canal.on('postgres_changes', { event: '*', schema: 'public', table: s.tabla, filter: s.filtro }, () => alCambiar());
    }
    canal.subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nombre, clave]);
}

// ---------------------------------------------------------------- lecturas
export function useCatalogo() {
  return useQuery({ queryKey: ['catalogo'], queryFn: api.obtenerCatalogo, staleTime: 5 * 60_000 });
}

/** Carta de un local, por páginas. Los filtros van al servidor: cada cambio de filtro es una consulta nueva. */
export function useMenuLocal(localId: string | undefined, filtros: { categoria?: string | null; texto?: string; vegetariano?: boolean; limite?: number }) {
  return useInfiniteQuery({
    queryKey: ['menu-local', localId, filtros.categoria ?? null, filtros.texto ?? '', !!filtros.vegetariano],
    queryFn: ({ pageParam }) => api.obtenerMenuLocal(localId!, { ...filtros, desde: pageParam, limite: filtros.limite ?? 24 }),
    initialPageParam: 0,
    getNextPageParam: (ultima, todas) => {
      const cargados = todas.reduce((a, p) => a + p.items.length, 0);
      return cargados < ultima.total ? cargados : undefined;
    },
    enabled: !!localId,
    staleTime: 5 * 60_000,
  });
}

export function useCategoriasLocal(localId: string | undefined) {
  return useQuery({ queryKey: ['categorias-local', localId], queryFn: () => api.obtenerCategoriasLocal(localId!), enabled: !!localId, staleTime: 5 * 60_000 });
}

/** Productos puntuales por id: el carrito, un plato, un pedido para repetir. */
export function useProductos(ids: string[]) {
  const clave = [...new Set(ids)].sort();
  return useQuery({ queryKey: ['productos', clave], queryFn: () => api.obtenerProductos(clave), enabled: clave.length > 0, staleTime: 60_000 });
}

/** Búsqueda de productos en todos los locales. Solo consulta con 2 letras o más. */
export function useBuscarProductos(texto: string) {
  const q = texto.trim();
  return useQuery({ queryKey: ['buscar-productos', q], queryFn: () => api.buscarProductos(q), enabled: q.length >= 2, staleTime: 60_000 });
}

export function useMisPedidos() {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(userId ? `pedidos-${userId}` : null, [{ tabla: 'pedidos', filtro: `cliente_id=eq.${userId}` }], () =>
    qc.invalidateQueries({ queryKey: ['pedidos', userId] }),
  );
  return useQuery({ queryKey: ['pedidos', userId], queryFn: () => api.misPedidos(userId!), enabled: !!userId });
}

export function usePedido(id: string | undefined) {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(
    id && userId ? `pedido-${id}` : null,
    [
      { tabla: 'pedidos', filtro: `id=eq.${id}` },
      { tabla: 'pedido_eventos', filtro: `pedido_id=eq.${id}` },
    ],
    () => qc.invalidateQueries({ queryKey: ['pedido', id] }),
  );
  return useQuery({ queryKey: ['pedido', id], queryFn: () => api.obtenerPedido(id!), enabled: !!id && !!userId });
}

export function useMisCasos() {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(userId ? `casos-${userId}` : null, [{ tabla: 'casos', filtro: `cliente_id=eq.${userId}` }], () =>
    qc.invalidateQueries({ queryKey: ['casos', userId] }),
  );
  return useQuery({ queryKey: ['casos', userId], queryFn: () => api.misCasos(userId!), enabled: !!userId });
}

export function useCaso(id: string | undefined) {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(
    id && userId ? `caso-${id}` : null,
    [
      { tabla: 'casos', filtro: `id=eq.${id}` },
      { tabla: 'caso_eventos', filtro: `caso_id=eq.${id}` },
    ],
    () => qc.invalidateQueries({ queryKey: ['caso', id] }),
  );
  return useQuery({ queryKey: ['caso', id], queryFn: () => api.obtenerCaso(id!), enabled: !!id && !!userId });
}

export function useRoles() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['roles', userId], queryFn: api.misRoles, enabled: !!userId });
}

export function usePermisosAdmin() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['admin-permisos', userId], queryFn: api.permisosAdmin, enabled: !!userId, staleTime: 5 * 60_000 });
}

/** Operación en vivo: se consulta cada 15 s mientras el tablero está abierto. */
export function useLiveSnapshot(activo: boolean) {
  return useQuery({ queryKey: ['ops-live'], queryFn: api.opsLiveSnapshot, enabled: activo, refetchInterval: activo ? 15_000 : false });
}
export function useReasignarRepartidor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { pedido: string; repartidor: string; motivo: string }) => api.opsReasignarRepartidor(v.pedido, v.repartidor, v.motivo),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['ops-live'] }), qc.invalidateQueries({ queryKey: ['admin-resumen'] }), qc.invalidateQueries({ queryKey: ['admin-pedidos'] })]),
  });
}

export function useForzarEntrega() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { pedido: string; motivo: string }) => api.opsForzarEntrega(v.pedido, v.motivo),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['ops-live'] }), qc.invalidateQueries({ queryKey: ['admin-resumen'] }), qc.invalidateQueries({ queryKey: ['admin-pedidos'] })]),
  });
}

// ---- Finanzas
export function useFinanzasResumen(desde: string, hasta: string, activo: boolean) {
  return useQuery({ queryKey: ['ops-finanzas', desde, hasta], queryFn: () => api.opsFinanzasResumen(desde, hasta), enabled: activo, refetchInterval: activo ? 60_000 : false });
}
export function useLibroMayor(pedido: string | null, activo: boolean) {
  return useQuery({ queryKey: ['ops-libro', pedido], queryFn: () => api.opsLibroMayor(pedido), enabled: activo });
}
export function useLiquidacionDetalle(id: string | null) {
  return useQuery({ queryKey: ['ops-liquidacion', id], queryFn: () => api.opsLiquidacionDetalle(id!), enabled: !!id });
}
function useInvalidarFinanzas() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: ['ops-finanzas'] }), qc.invalidateQueries({ queryKey: ['ops-libro'] }), qc.invalidateQueries({ queryKey: ['ops-liquidacion'] })]);
}
export function useRegistrarDeposito() {
  const inv = useInvalidarFinanzas();
  return useMutation({ mutationFn: (v: { repartidor: string; monto: number; nota: string }) => api.opsRegistrarDeposito(v.repartidor, v.monto, v.nota), onSuccess: inv });
}
export function useAjusteManual() {
  const inv = useInvalidarFinanzas();
  return useMutation({ mutationFn: (v: { parte: 'merchant' | 'rider'; parteId: string; monto: number; motivo: string }) => api.opsAjusteManual(v.parte, v.parteId, v.monto, v.motivo), onSuccess: inv });
}
export function useCrearLiquidacion() {
  const inv = useInvalidarFinanzas();
  return useMutation({ mutationFn: (v: { desde: string; hasta: string }) => api.opsCrearLiquidacion(v.desde, v.hasta), onSuccess: inv });
}
export function useActualizarLiquidacion() {
  const inv = useInvalidarFinanzas();
  return useMutation({ mutationFn: (v: { id: string; estado: string; referencia: string }) => api.opsActualizarLiquidacion(v.id, v.estado, v.referencia), onSuccess: inv });
}

export function useDatosFiscales(local: string) {
  return useQuery({ queryKey: ['ops-fiscal', local], queryFn: () => api.opsObtenerFiscal(local) });
}
export function useGuardarFiscal(local: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { razonSocial: string; cuit: string; comision: number }) => api.opsGuardarFiscal(local, v.razonSocial, v.cuit, v.comision),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['ops-fiscal', local] }), qc.invalidateQueries({ queryKey: ['ops-kyb'] })]),
  });
}
export function useGuardarBanco(local: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { titular: string; cbu: string; alias: string }) => api.opsGuardarBanco(local, v.titular, v.cbu, v.alias),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['ops-fiscal', local] }), qc.invalidateQueries({ queryKey: ['ops-kyb'] })]),
  });
}
export function useResolverKyb(local: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { estado: string; motivo: string }) => api.opsResolverKyb(local, v.estado, v.motivo),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['ops-fiscal', local] }), qc.invalidateQueries({ queryKey: ['ops-kyb'] }), qc.invalidateQueries({ queryKey: ['ops-comercios-cobro'] })]),
  });
}
export function useColaKyb(estado: string | null, activo: boolean) {
  return useQuery({ queryKey: ['ops-kyb', estado], queryFn: () => api.opsKybLista(estado), enabled: activo });
}
export function useComerciosCobro(activo: boolean) {
  return useQuery({ queryKey: ['ops-comercios-cobro'], queryFn: api.opsComerciosCobro, enabled: activo });
}

// ---- Soporte
export function useCasosLista(filtro: 'abiertos' | 'resueltos' | 'todos', activo: boolean) {
  return useQuery({ queryKey: ['ops-casos', filtro], queryFn: () => api.opsCasosLista(filtro), enabled: activo, refetchInterval: activo ? 60_000 : false });
}
export function useCaso360(id: string | null) {
  return useQuery({ queryKey: ['ops-caso', id], queryFn: () => api.opsCaso360(id!), enabled: !!id });
}
/** Acciones sobre un reclamo desde Soporte (las mismas del servidor); refresca la vista 360° y las listas. */
export function useAccionCasoOps(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (accion: api.AccionCaso) => api.accionCaso(id, accion),
    onSettled: () => Promise.all(['ops-caso', 'ops-casos', 'admin-reclamos', 'admin-resumen', 'caso', 'casos', 'atencion'].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
}

// ---- Plataforma: interruptores, tarifas, despacho, integraciones
export function useConfigPedido(local: string | undefined, barrio?: string) {
  return useQuery({ queryKey: ['config-pedido', local, barrio ?? null], queryFn: () => api.configPedido(local!, barrio), enabled: !!local, staleTime: 30_000 });
}
export function useZonas(activo: boolean) {
  return useQuery({ queryKey: ['ops-zonas'], queryFn: api.opsZonasLista, enabled: activo });
}
export function useGuardarZona() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { id: string | null; nombre: string; recargo: number; activa: boolean }) => api.opsZonaGuardar(v.id, v.nombre, v.recargo, v.activa), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-zonas'] }) });
}
export function useZonaBarrios() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { zona: string; barrios: string[] }) => api.opsZonaBarrios(v.zona, v.barrios), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-zonas'] }) });
}
export function useBarrioActivo() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { barrio: string; activo: boolean }) => api.opsBarrioActivo(v.barrio, v.activo), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-zonas'] }) });
}
export function useFlags(activo: boolean) {
  return useQuery({ queryKey: ['ops-flags'], queryFn: api.opsFlagsLista, enabled: activo, refetchInterval: activo ? 30_000 : false });
}
export function useFlagSet() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { clave: string; activo: boolean }) => api.opsFlagSet(v.clave, v.activo), onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['ops-flags'] }), qc.invalidateQueries({ queryKey: ['ops-tarifas'] })]) });
}
export function useFlagExcepcion() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { clave: string; comercio: string; activo: boolean | null }) => api.opsFlagExcepcion(v.clave, v.comercio, v.activo), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-flags'] }) });
}
export function useTarifas(activo: boolean) {
  return useQuery({ queryKey: ['ops-tarifas'], queryFn: api.opsTarifasObtener, enabled: activo });
}
export function useGuardarServicio() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { pct: number; minimo: number; maximo: number | null }) => api.opsServicioGuardar(v.pct, v.minimo, v.maximo), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-tarifas'] }) });
}
export function useGuardarLluvia() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (m: number) => api.opsLluviaGuardar(m), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-tarifas'] }) });
}
export function useDespacho(activo: boolean) {
  return useQuery({ queryKey: ['ops-despacho'], queryFn: api.opsDespachoObtener, enabled: activo });
}
export function useGuardarDespacho() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (d: Record<string, unknown>) => api.opsDespachoGuardar(d), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-despacho'] }) });
}
export function useWebhooks(estado: string | null, proveedor: string | null, activo: boolean) {
  return useQuery({ queryKey: ['ops-webhooks', estado, proveedor], queryFn: () => api.opsWebhooksLista(estado, proveedor), enabled: activo, refetchInterval: activo ? 30_000 : false });
}

// ---- Marketing
export function usePromos(activo: boolean) {
  return useQuery({ queryKey: ['ops-promos'], queryFn: api.opsPromosLista, enabled: activo, refetchInterval: activo ? 60_000 : false });
}
export function useGuardarPromo() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { id: string | null; datos: Record<string, unknown> }) => api.opsPromoGuardar(v.id, v.datos), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-promos'] }) });
}
export function useEstadoPromo() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { id: string; estado: string }) => api.opsPromoEstado(v.id, v.estado), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-promos'] }) });
}

export function useAds(activo: boolean) {
  return useQuery({ queryKey: ['ops-ads'], queryFn: api.opsAdsLista, enabled: activo });
}
export function useGuardarAd() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { id: string | null; datos: Record<string, unknown> }) => api.opsAdGuardar(v.id, v.datos), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-ads'] }) });
}
export function useEstadoAd() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { id: string; activo: boolean }) => api.opsAdEstado(v.id, v.activo), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-ads'] }) });
}
/** Publicidad del inicio. Si falla, el inicio sigue funcionando sin anuncios. */
export function useAnuncios() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['anuncios', userId], queryFn: api.anunciosActivos, enabled: !!userId, staleTime: 5 * 60_000, retry: false });
}

export function useDocumentos(local: string) {
  return useQuery({ queryKey: ['ops-docs', local], queryFn: () => api.opsDocsLista(local) });
}
export function useSubirDocumento(local: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { tipo: string; archivo: { name: string; type: string; size: number } }) => api.subirDocumento(local, v.tipo, v.archivo), onSuccess: () => qc.invalidateQueries({ queryKey: ['ops-docs', local] }) });
}

export function useCompensarCaso(id: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { monto: number; dias: number }) => api.opsCasoCompensar(id, v.monto, v.dias), onSuccess: () => Promise.all(['ops-caso', 'ops-casos', 'caso', 'casos'].map((k) => qc.invalidateQueries({ queryKey: [k] }))) });
}

export function useCancelarPedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { pedido: string; motivo: string; responsable: string; nota: string }) => api.opsCancelarPedido(v.pedido, v.motivo, v.responsable, v.nota),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['ops-live'] }), qc.invalidateQueries({ queryKey: ['admin-resumen'] }), qc.invalidateQueries({ queryKey: ['admin-pedidos'] })]),
  });
}

export function usePedidosLocal(localId: string | null) {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(
    localId && userId ? `local-${localId}` : null,
    [
      { tabla: 'pedidos', filtro: `local_id=eq.${localId}` },
      { tabla: 'pedido_eventos' },
    ],
    () => qc.invalidateQueries({ queryKey: ['local', localId] }),
  );
  return useQuery({
    queryKey: ['local', localId, 'pedidos'],
    queryFn: () => api.pedidosDelLocal(localId!),
    enabled: !!localId && !!userId,
  });
}

export function useCasosLocal(localId: string | null) {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(localId && userId ? `casos-local-${localId}` : null, [{ tabla: 'casos' }], () =>
    qc.invalidateQueries({ queryKey: ['local', localId, 'casos'] }),
  );
  return useQuery({
    queryKey: ['local', localId, 'casos'],
    queryFn: () => api.casosDelLocal(localId!),
    enabled: !!localId && !!userId,
  });
}

export function useCasosAtencion(activo: boolean) {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(activo && userId ? 'atencion' : null, [{ tabla: 'casos' }, { tabla: 'caso_eventos' }], () =>
    qc.invalidateQueries({ queryKey: ['atencion'] }),
  );
  return useQuery({ queryKey: ['atencion', 'casos'], queryFn: api.casosDeAtencion, enabled: activo && !!userId });
}

export function useMisAltas() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['altas', userId], queryFn: () => api.misSolicitudesAlta(userId!), enabled: !!userId });
}

// ---------------------------------------------------------------- escrituras
export function useCrearPedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ carrito, intentoId, cupon }: { carrito: Carrito; intentoId: string; cupon?: string }) => api.crearPedido(carrito, intentoId, cupon),
    onSuccess: (pedido) => {
      qc.setQueryData(['pedido', pedido.id], pedido);
      qc.invalidateQueries({ queryKey: ['pedidos'] });
    },
  });
}

export function useValidarCupon() {
  return useMutation({ mutationFn: ({ codigo, carrito }: { codigo: string; carrito: Carrito }) => api.validarCupon(codigo, carrito) });
}

export function useAvanzarPedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, desde }: { id: string; desde: EstadoPedido }) => api.avanzarPedido(id, desde),
    onSettled: (_r, _e, v) => {
      qc.invalidateQueries({ queryKey: ['local'] });
      qc.invalidateQueries({ queryKey: ['pedido', v.id] });
    },
  });
}

export function useAbrirCaso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { pedidoId: string; faltantes: { itemId: string; cantidad: number }[]; solicitud: TipoSolucion; explicacion: string }) =>
      api.abrirCaso(v.pedidoId, v.faltantes, v.solicitud, v.explicacion),
    onSuccess: (caso) => {
      qc.setQueryData(['caso', caso.id], caso);
      qc.invalidateQueries({ queryKey: ['casos'] });
    },
  });
}

export function useAccionCaso() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ casoId, accion }: { casoId: string; accion: api.AccionCaso }) => api.accionCaso(casoId, accion),
    onSettled: (_r, _e, v) => {
      qc.invalidateQueries({ queryKey: ['caso', v.casoId] });
      qc.invalidateQueries({ queryKey: ['casos'] });
      qc.invalidateQueries({ queryKey: ['atencion'] });
      qc.invalidateQueries({ queryKey: ['local'] });
    },
  });
}

export function useCanjearInvitacion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (codigo: string) => api.canjearInvitacion(codigo),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  });
}

export function useSolicitarAlta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (f: FormularioAlta) => api.solicitarAlta(f),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['altas'] }),
  });
}

// ---------------------------------------------------------------- backoffice
export function useAltasAdmin(activo: boolean, estado: EstadoAlta | null) {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(activo && userId ? 'altas-admin' : null, [{ tabla: 'solicitudes_alta' }], () =>
    qc.invalidateQueries({ queryKey: ['altas-admin'] }),
  );
  return useQuery({
    queryKey: ['altas-admin', estado],
    queryFn: () => api.listarAltas(estado),
    enabled: activo && !!userId,
  });
}

export function useResolverAlta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; estado: 'documentos_recibidos' | 'verificada' | 'rechazada'; motivo?: string }) =>
      api.resolverAlta(v.id, v.estado, v.motivo),
    onSettled: () => qc.invalidateQueries({ queryKey: ['altas-admin'] }),
  });
}

export function useComercioTurnos(localId: string | null | undefined) {
  return useQuery({ queryKey: ['comercio-turnos', localId], queryFn: () => api.comercioTurnos(localId!), enabled: !!localId, refetchInterval: 60_000 });
}

export function useCatalogoEditable(activo: boolean) {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['catalogo-editable', userId], queryFn: api.catalogoEditable, enabled: activo && !!userId });
}

export function useActualizarProducto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { itemId: string; precio: number; disponible: boolean }) => api.actualizarProducto(v.itemId, v.precio, v.disponible),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['catalogo-editable'] });
      qc.invalidateQueries({ queryKey: ['catalogo'] });
    },
  });
}

export function useBorrarMisDatos() {
  return useMutation({ mutationFn: () => api.borrarMisDatos() });
}

// ---------------------------------------------------------------- turnos
export function useTurnosLibres(servicioId: string | undefined) {
  const { userId } = useSesion();
  return useQuery({
    queryKey: ['turnos-libres', servicioId],
    queryFn: () => api.turnosLibres(servicioId!),
    enabled: !!servicioId && !!userId,
    staleTime: 15_000,
  });
}

export function useReservarTurno() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { servicioId: string; inicio: string }) => api.reservarTurno(v.servicioId, v.inicio),
    onSettled: (_r, _e, v) => {
      qc.invalidateQueries({ queryKey: ['turnos-libres', v.servicioId] });
      qc.invalidateQueries({ queryKey: ['mis-turnos'] });
    },
  });
}

export function useCancelarTurno() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.cancelarTurno(id),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['mis-turnos'] });
      qc.invalidateQueries({ queryKey: ['turnos-libres'] });
    },
  });
}

export function useMisTurnos() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['mis-turnos', userId], queryFn: api.misTurnos, enabled: !!userId });
}

// ---------------------------------------------------------------- favoritos
export function useFavoritos() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['favoritos', userId], queryFn: api.misFavoritos, enabled: !!userId, staleTime: 5 * 60_000 });
}

export function useAlternarFavorito() {
  const qc = useQueryClient();
  const { userId } = useSesion();
  return useMutation({
    mutationFn: (localId: string) => api.alternarFavorito(localId),
    // Actualización optimista: se revierte si el servidor rechaza.
    onMutate: async (localId: string) => {
      const clave = ['favoritos', userId];
      await qc.cancelQueries({ queryKey: clave });
      const previo = qc.getQueryData<string[]>(clave);
      const lista = previo ?? [];
      qc.setQueryData<string[]>(clave, lista.includes(localId) ? lista.filter((x) => x !== localId) : [localId, ...lista]);
      return { previo, clave };
    },
    onError: (_e, _v, ctx) => {
      if (ctx) qc.setQueryData(ctx.clave, ctx.previo);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['favoritos', userId] }),
  });
}

// ---------------------------------------------------------------- repartidores
export function useMiRepartidor() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['repartidor', userId], queryFn: () => api.miRepartidor(userId!), enabled: !!userId });
}

function useInvalidarReparto() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['repartidor'] });
    qc.invalidateQueries({ queryKey: ['entregas'] });
    qc.invalidateQueries({ queryKey: ['ofertas'] });
  };
}

export function useSolicitarRepartidor() {
  const invalidar = useInvalidarReparto();
  return useMutation({ mutationFn: api.solicitarRepartidor, onSuccess: invalidar });
}
export function useFijarDisponible() {
  const invalidar = useInvalidarReparto();
  return useMutation({ mutationFn: api.fijarDisponible, onSuccess: invalidar });
}
/** Ofertas: se consultan cada 30 s solo mientras el repartidor está disponible y la pantalla está abierta. */
export function useEntregasDisponibles(activo: boolean) {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['ofertas', userId], queryFn: api.entregasDisponibles, enabled: !!userId && activo, refetchInterval: activo ? 30_000 : false });
}
export function useMisEntregas(activo: boolean) {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['entregas', userId], queryFn: () => api.misEntregas(userId!), enabled: !!userId && activo });
}
export function useTomarEntrega() {
  const invalidar = useInvalidarReparto();
  return useMutation({ mutationFn: api.tomarEntrega, onSettled: invalidar });
}
export function useLiberarEntrega() {
  const invalidar = useInvalidarReparto();
  return useMutation({ mutationFn: api.liberarEntrega, onSettled: invalidar });
}
export function useAvanzarEntrega() {
  const invalidar = useInvalidarReparto();
  return useMutation({ mutationFn: (v: { id: string; desde: string }) => api.avanzarEntrega(v.id, v.desde), onSettled: invalidar });
}
export function useEntregarConCodigo() {
  const invalidar = useInvalidarReparto();
  return useMutation({ mutationFn: (v: { id: string; codigo: string }) => api.entregarConCodigo(v.id, v.codigo), onSettled: invalidar });
}
export function useCodigoEntrega(id: string | undefined, activo: boolean) {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['codigo-entrega', id], queryFn: () => api.miCodigoEntrega(id!), enabled: !!id && !!userId && activo });
}
export function useRepartidoresAdmin(activo: boolean) {
  return useQuery({ queryKey: ['repartidores-admin'], queryFn: () => api.listarRepartidores(null), enabled: activo });
}
export function useResolverRepartidor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { usuario: string; estado: 'aprobado' | 'rechazado' | 'suspendido'; motivo?: string }) => api.resolverRepartidor(v.usuario, v.estado, v.motivo),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['repartidores-admin'] }),
  });
}

// ---------------------------------------------------------------- panel de administración
export function useResumenAdmin(activo: boolean) {
  return useQuery({ queryKey: ['admin-resumen'], queryFn: api.resumenAdmin, enabled: activo, refetchInterval: activo ? 60_000 : false });
}
export function usePedidosAdmin(activo: boolean, grupo: api.GrupoPedidos) {
  return useQuery({ queryKey: ['admin-pedidos', grupo], queryFn: () => api.pedidosAdmin(grupo), enabled: activo });
}
export function useReclamosAdmin(activo: boolean) {
  return useQuery({ queryKey: ['admin-reclamos'], queryFn: api.reclamosAdmin, enabled: activo });
}
export function useAuditoriaAdmin(activo: boolean) {
  return useQuery({ queryKey: ['admin-auditoria'], queryFn: api.auditoriaAdmin, enabled: activo });
}

// Cualquier cambio de un negocio invalida el catálogo público y el editable.
function useInvalidarNegocios() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['catalogo'] });
    qc.invalidateQueries({ queryKey: ['config-pedido'] });
    qc.invalidateQueries({ queryKey: ['catalogo-editable'] });
    qc.invalidateQueries({ queryKey: ['admin-local'] });
    qc.invalidateQueries({ queryKey: ['admin-locales'] });
  };
}
export function usePuedeAutorizarEnvioPropio() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['autorizar-envio-propio', userId], queryFn: api.puedeAutorizarEnvioPropio, enabled: !!userId });
}
export function useAutorizarEnvioPropio() {
  const invalidar = useInvalidarNegocios();
  return useMutation({
    mutationFn: (v: { local: string; activo: boolean }) => api.autorizarEnvioPropio(v.local, v.activo),
    onSuccess: invalidar,
  });
}
export function useAdminGuardarLocal() {
  const invalidar = useInvalidarNegocios();
  return useMutation({ mutationFn: (v: { local: string; datos: api.DatosLocal }) => api.adminGuardarLocal(v.local, v.datos), onSuccess: invalidar });
}
export function useAdminGuardarProducto() {
  const invalidar = useInvalidarNegocios();
  return useMutation({ mutationFn: (v: { local: string; item: string | null; datos: api.DatosProducto }) => api.adminGuardarProducto(v.local, v.item, v.datos), onSuccess: invalidar });
}
export function useAdminEliminarProducto() {
  const invalidar = useInvalidarNegocios();
  return useMutation({ mutationFn: (v: { local: string; item: string }) => api.adminEliminarProducto(v.local, v.item), onSuccess: invalidar });
}
export function useAdminGuardarServicio() {
  const invalidar = useInvalidarNegocios();
  return useMutation({ mutationFn: (v: { local: string; servicio: string | null; datos: api.DatosServicio }) => api.adminGuardarServicio(v.local, v.servicio, v.datos), onSuccess: invalidar });
}
export function useAdminEliminarServicio() {
  const invalidar = useInvalidarNegocios();
  return useMutation({ mutationFn: (v: { local: string; servicio: string }) => api.adminEliminarServicio(v.local, v.servicio), onSuccess: invalidar });
}

export function useAdminLocales(texto: string, pagina: number, activo: boolean) {
  return useQuery({ queryKey: ['admin-locales', texto, pagina], queryFn: () => api.adminListarLocales(texto, pagina), enabled: activo, placeholderData: (prev) => prev });
}
export function useLocalAdmin(id: string | null) {
  return useQuery({ queryKey: ['admin-local', id], queryFn: () => api.obtenerLocal(id!), enabled: !!id });
}

export function useSemanaAdmin(activo: boolean) {
  return useQuery({ queryKey: ['admin-semana'], queryFn: api.semanaAdmin, enabled: activo, staleTime: 5 * 60_000 });
}

export function useMiCuenta() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['cuenta', userId], queryFn: api.miCuenta, enabled: !!userId });
}

// ---------------------------------------------------------------- portal de Comercio
export function useComercioResumen(localId: string | null) {
  return useQuery({ queryKey: ['comercio-resumen', localId], queryFn: () => api.comercioResumen(localId!), enabled: !!localId, refetchInterval: 60_000 });
}
export function useComercioPedidos(f: { local: string | null; desde: string; hasta: string; grupo: GrupoPedidosLocal; busqueda: string; pagina: number }) {
  return useQuery({
    queryKey: ['comercio-pedidos', f],
    queryFn: () => api.comercioPedidos({ ...f, local: f.local! }),
    enabled: !!f.local,
    placeholderData: (previa) => previa,
  });
}
export function useComercioReporte(localId: string | null, desde: string, hasta: string) {
  return useQuery({ queryKey: ['comercio-reporte', localId, desde, hasta], queryFn: () => api.comercioReporte(localId!, desde, hasta), enabled: !!localId });
}

// ---------------------------------------------------------------- calificaciones
export function useMisCalificaciones() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['calificaciones', userId], queryFn: api.misCalificaciones, enabled: !!userId });
}
export function useCalificarPedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.calificarPedido,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['calificaciones'] }),
  });
}
export function useComercioCalificaciones(localId: string | null, desde: string, hasta: string) {
  return useQuery({ queryKey: ['comercio-calificaciones', localId, desde, hasta], queryFn: () => api.comercioCalificaciones(localId!, desde, hasta), enabled: !!localId });
}

// ---------------------------------------------------------------- direcciones guardadas
export function useMisDirecciones() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['direcciones', userId], queryFn: api.misDirecciones, enabled: !!userId });
}
export function useGuardarDireccion() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.guardarDireccion, onSuccess: () => qc.invalidateQueries({ queryKey: ['direcciones'] }) });
}
export function useBorrarDireccion() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.borrarDireccion, onSuccess: () => qc.invalidateQueries({ queryKey: ['direcciones'] }) });
}

// ---------------------------------------------------------------- cupones y notificaciones
export function useMisCupones() {
  const { userId } = useSesion();
  return useQuery({ queryKey: ['mis-cupones', userId], queryFn: api.misCupones, enabled: !!userId });
}
export function useNotificaciones() {
  const { userId } = useSesion();
  const qc = useQueryClient();
  useTiempoReal(userId ? `notificaciones-${userId}` : null, [{ tabla: 'notificaciones', filtro: `user_id=eq.${userId}` }], () => qc.invalidateQueries({ queryKey: ['notificaciones', userId] }));
  return useQuery({ queryKey: ['notificaciones', userId], queryFn: api.misNotificaciones, enabled: !!userId });
}
export function useMarcarLeidas() {
  const { userId } = useSesion();
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.marcarNotificacionesLeidas, onSuccess: () => qc.invalidateQueries({ queryKey: ['notificaciones', userId] }) });
}

// ---------------------------------------------------------------- portal de Comercio: horarios, pausa y finanzas
export function useGuardarHorario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { local: string; horario: FranjaEditable[] }) => api.comercioGuardarHorario(v.local, v.horario),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['catalogo'] }),
  });
}
export function usePausarPedidos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { local: string; modo: ModoPausa }) => api.comercioPausar(v.local, v.modo),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['catalogo'] }),
  });
}
export function useComercioFinanzas(localId: string | null, desde: string, hasta: string) {
  return useQuery({ queryKey: ['comercio-finanzas', localId, desde, hasta], queryFn: () => api.comercioFinanzas(localId!, desde, hasta), enabled: !!localId });
}

// ---------------------------------------------------------------- equipo del comercio
export function useEquipoComercio(localId: string | null, activo: boolean) {
  return useQuery({ queryKey: ['equipo', localId], queryFn: () => api.comercioEquipo(localId!), enabled: !!localId && activo });
}
export function useEquipoAdmin(localId: string | null) {
  return useQuery({ queryKey: ['equipo-admin', localId], queryFn: () => api.opsEquipoLocal(localId!), enabled: !!localId });
}
function useInvalidarEquipo() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: ['equipo'] }), qc.invalidateQueries({ queryKey: ['equipo-admin'] }), qc.invalidateQueries({ queryKey: ['roles'] })]);
}
export function useInvitarEquipo() {
  const inv = useInvalidarEquipo();
  return useMutation({ mutationFn: (v: { local: string; admin?: { rol: 'encargado' | 'staff' } }) => (v.admin ? api.opsCrearInvitacionLocal(v.local, v.admin.rol) : api.comercioInvitar(v.local)), onSuccess: inv });
}
export function useRevocarInvitacion() {
  const inv = useInvalidarEquipo();
  return useMutation({ mutationFn: (v: { local: string; ref: string; admin?: boolean }) => (v.admin ? api.opsRevocarInvitacionLocal(v.local, v.ref) : api.comercioRevocarInvitacion(v.local, v.ref)), onSuccess: inv });
}
export function useCambiarRol() {
  const inv = useInvalidarEquipo();
  return useMutation({ mutationFn: (v: { local: string; usuario: string; rol: 'encargado' | 'staff' }) => api.comercioCambiarRol(v.local, v.usuario, v.rol), onSuccess: inv });
}
export function useQuitarMiembro() {
  const inv = useInvalidarEquipo();
  return useMutation({ mutationFn: (v: { local: string; usuario: string }) => api.comercioQuitarMiembro(v.local, v.usuario), onSuccess: inv });
}

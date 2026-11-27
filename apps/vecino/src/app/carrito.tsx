import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTema } from '@tuki/core/src/ui/tema';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Campo, Chip, Contador, GrupoChips, Segmentado } from '@tuki/core/src/ui/Controles';
import { SelectorBarrio } from '@tuki/core/src/ui/SelectorBarrio';
import { aplicablesEn } from '@tuki/core/src/domain/cupones';
import { cubreBarrio, guardadaIgual, paraCarrito, predeterminada, tieneEnvioPropio } from '@tuki/core/src/domain/direcciones';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio, Precio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { FilaImporte } from '@tuki/core/src/ui/pedidos';
import { tactil } from '@tuki/core/src/ui/tactil';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useCatalogo, useConfigPedido, useCrearPedido, useGuardarDireccion, useMisCupones, useMisDirecciones, useProductos, useValidarCupon } from '@tuki/core/src/backend/consultas';
import { conMenu } from '@tuki/core/src/domain/menuLocal';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { calcularTotales } from '@tuki/core/src/domain/totales';
import { estaAbierto, proximaApertura } from '@tuki/core/src/domain/clock';
import { pausaActiva, recibePedidos, textoPausa } from '@tuki/core/src/domain/horarios';
import { formatPesos } from '@tuki/core/src/domain/money';
import { envioConRecargo, recargoTotal, tarifaServicio } from '@tuki/core/src/domain/plataforma';


export default function CarritoPantalla() {
  const router = useRouter();
  const escritorio = useWindowDimensions().width >= 900;
  const { c } = useTema();
  const { cupon: cuponParam } = useLocalSearchParams<{ cupon?: string }>();
  const ahora = useAhora();
  const { data: locales, isLoading, error, refetch } = useCatalogo();
  const { carrito, intentoId, listo, actualizar, vaciar } = useCarrito();
  const { estado: sesion, reintentar } = useSesion();
  const crear = useCrearPedido();
  const validar = useValidarCupon();
  const { data: direcciones } = useMisDirecciones();
  const guardadas = useMemo(() => direcciones ?? [], [direcciones]);
  const guardarDir = useGuardarDireccion();
  const [nombreDir, setNombreDir] = useState<string | null>(null);
  const [avisoDir, setAvisoDir] = useState<string | null>(null);
  const precargada = useRef(false);
  // Guarda síncrona: un doble toque antes de que React re-renderice no puede disparar dos pedidos.
  const enviando = useRef(false);
  const [intentado, setIntentado] = useState(false);
  const [codigo, setCodigo] = useState(typeof cuponParam === 'string' ? cuponParam.toUpperCase().slice(0, 24) : '');
  const misCupones = useMisCupones().data;
  // El descuento depende de lo que hay en el carrito: si cambia, hay que volver a validarlo.
  const [cupon, setCupon] = useState<{ codigo: string; nombre: string; descuento: number; clave: string } | null>(null);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const localBase = carrito ? locales?.find((l) => l.id === carrito.localId) : undefined;
  // El carrito pide solo sus productos (precio y disponibilidad vigentes); el catálogo llega sin cartas.
  const productosCarrito = useProductos(carrito?.lineas.map((l) => l.itemId) ?? []);
  const local = useMemo(() => (localBase ? conMenu(localBase, productosCarrito.data ?? []) : undefined), [localBase, productosCarrito.data]);
  const config = useConfigPedido(local?.id, carrito?.entrega === 'envio' && carrito.barrio ? carrito.barrio : undefined).data;
  const mostrarEnvio = !!local && tieneEnvioPropio(local) && config?.envio_domicilio !== false;
  const retiroForzado = !!local && !mostrarEnvio && carrito?.entrega === 'envio';
  useEffect(() => {
    if (retiroForzado) actualizar({ entrega: 'retiro' });
  }, [retiroForzado, actualizar]);
  const lineas = carrito?.lineas.filter((l) => l.cantidad > 0) ?? [];
  const claveCarrito = JSON.stringify([carrito?.localId, lineas, carrito?.entrega]);
  const aplicado = cupon && cupon.clave === claveCarrito ? cupon : null;

  // El barrio lo elige la persona entre los que cubre el local; si quedó uno viejo que ya no cubre, se limpia.
  // Si el local cubre un solo barrio, se completa solo. La propina queda en cero.
  useEffect(() => {
    if (!carrito || !local || carrito.entrega !== 'envio' || !mostrarEnvio) return;
    const cubre = local.barriosEnvio.includes(carrito.barrio);
    const unico = local.barriosEnvio.length === 1 ? local.barriosEnvio[0] : '';
    if ((!cubre && carrito.barrio !== unico) || carrito.propina !== 0) {
      actualizar({ barrio: cubre ? carrito.barrio : unico, propina: 0 });
    }
  }, [carrito, local, mostrarEnvio, actualizar]);

  // Si no escribió nada todavía, se propone la dirección predeterminada (una sola vez por carrito).
  useEffect(() => {
    if (!mostrarEnvio || precargada.current || !carrito || !local || carrito.entrega !== 'envio' || carrito.direccion.trim() !== '') return;
    const d = predeterminada(guardadas);
    if (!d) return;
    precargada.current = true;
    if (cubreBarrio(local.barriosEnvio, d.barrio)) actualizar(paraCarrito(d));
  }, [guardadas, carrito, local, mostrarEnvio, actualizar]);

  const cargandoProductos = lineas.length > 0 && productosCarrito.isPending;
  if (!listo || isLoading || cargandoProductos || retiroForzado || (error && !locales)) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Tu pedido" onVolver={volver} />}>
        {error && !locales ? <EstadoError error={error} onReintentar={() => refetch()} /> : <EstadoCarga />}
      </Pantalla>
    );
  }
  if (!carrito || !local || lineas.length === 0) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Tu pedido" onVolver={volver} />}>
        <EstadoVacio
          icono="comida"
          titulo="Tu pedido está vacío"
          texto="Elegí un local y sumá lo que quieras."
          accion={<Boton texto="Ver comercios" ancho onPress={() => router.replace('/')} />}
        />
      </Pantalla>
    );
  }

  const t = calcularTotales(local, lineas, { entrega: carrito.entrega, barrio: carrito.barrio, propina: carrito.propina });
  // Vista previa: tarifa de servicio y recargo por lluvia. El total definitivo lo calcula el servidor al confirmar.
  const recargo = carrito.entrega === 'envio' ? recargoTotal(config?.recargo_lluvia ?? 1, config?.recargo_zona ?? 1) : 1;
  const envioFinal = envioConRecargo(t.envio, recargo);
  const servicio = tarifaServicio(t.comida, config?.servicio);
  const sinEnvio = carrito.entrega === 'envio' && (config?.envio_domicilio === false || config?.barrio_disponible === false);
  const sinEfectivo = config?.efectivo === false;
  const totalFinal = Math.max(0, t.comida + envioFinal + carrito.propina + servicio - (aplicado?.descuento ?? 0));
  const abierto = recibePedidos(local, estaAbierto, ahora);
  const pausado = pausaActiva(local.pausadoHasta, ahora);
  const sinDireccion = carrito.entrega === 'envio' && carrito.direccion.trim().length < 5;
  const sinBarrio = carrito.entrega === 'envio' && !carrito.barrio;
  const sinSesion = sesion.tipo === 'sin_sesion';
  const bloqueado = !abierto || (!t.cubreBarrio && !sinBarrio) || !t.disponible || sinSesion || sesion.tipo === 'cargando';
  const bloqueadoConfig = bloqueado || sinEnvio || sinEfectivo;

  const cambiarCantidad = (itemId: string, talle: string | undefined, cantidad: number) =>
    actualizar({ lineas: carrito.lineas.map((l) => (l.itemId === itemId && (l.talle ?? '') === (talle ?? '') ? { ...l, cantidad } : l)).filter((l) => l.cantidad > 0) });

  const confirmar = () => {
    setIntentado(true);
    if (enviando.current || crear.isPending) return;
    if (sinDireccion || sinBarrio || bloqueadoConfig || !intentoId) return;
    enviando.current = true;
    crear.mutate(
      { carrito: { ...carrito, lineas }, intentoId, cupon: aplicado?.codigo },
      {
        onSuccess: (pedido) => {
          tactil.exito();
          vaciar();
          router.replace(`/pedido/${pedido.id}`);
        },
        onError: () => {
          enviando.current = false;
          tactil.error();
        },
      },
    );
  };

  const confirmarPedido = (
    <>
      {crear.isError ? <Aviso tono="error" texto={mensajeDeError(crear.error)} /> : null}
      {!intentado && !crear.isPending && (sinBarrio || sinDireccion) ? (
        <Texto variante="nota" tono="secundario" testID="falta-envio">
          {sinBarrio ? 'Falta elegir el barrio de entrega.' : 'Falta escribir la calle y la altura.'}
        </Texto>
      ) : null}
      <Boton
        texto={crear.isPending ? 'Enviando pedido…' : `Confirmar pedido · ${formatPesos(totalFinal)}`}
        cargando={crear.isPending}
        deshabilitado={bloqueadoConfig}
        ancho
        onPress={confirmar}
        ayuda={`Se envía a ${local.nombre}. Pagás en efectivo.`}
        testID="confirmar-pedido"
      />
    </>
  );

  return (
    <Pantalla
      anchoMaximo={escritorio ? 1060 : undefined}
      barra={<BarraSuperior titulo="Tu pedido" subtitulo={local.nombre} onVolver={volver} />}
      pie={escritorio ? undefined : <Pie>{confirmarPedido}</Pie>}
    >
      {sinSesion ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso
            tono="alerta"
            titulo="Todavía no podés confirmar pedidos"
            texto={sesion.error.message}
            accion={<Boton texto="Reintentar" icono="reiniciar" variante="secundario" onPress={reintentar} />}
          />
        </View>
      ) : null}
      {sinEfectivo ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso tono="alerta" titulo="Pedidos en pausa" texto="Por ahora no estamos tomando pedidos en efectivo. Tu pedido queda guardado: probá de nuevo más tarde." />
        </View>
      ) : null}
      {sinEnvio && !sinEfectivo ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso tono="alerta" titulo="Sin envío a domicilio por ahora" texto={config?.barrio_disponible === false ? `Por ahora no hacemos envíos a ${carrito.barrio}. Podés elegir retirar en el local.` : 'Podés elegir retirar en el local.'} accion={<Boton texto="Retirar en el local" variante="secundario" onPress={() => actualizar({ entrega: 'retiro' })} />} />
        </View>
      ) : null}
      {!abierto ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso tono="alerta" titulo={pausado ? `${local.nombre} pausó los pedidos` : `${local.nombre} está cerrado`} texto={pausado ? `${textoPausa(local.pausadoHasta!, ahora)}. Tu pedido queda guardado.` : `Abre ${proximaApertura(local.horario, ahora) ?? 'pronto'}. Tu pedido queda guardado.`} />
        </View>
      ) : null}

      <View style={[s.cuerpo, escritorio && s.columnas]}>
        <View style={s.detalle}>
          <Seccion destacado titulo="Productos">
            <Grupo>
              {t.lineas.map((l) => (
                <Fila
                  key={`${l.itemId}|${l.talle ?? ''}`}
                  titulo={l.nombre}
                  detalle={`${formatPesos(l.precio)} c/u${l.talle ? ` · talle ${l.talle}` : ''}`}
                  derecha={<Contador etiqueta={`${l.nombre}${l.talle ? ` talle ${l.talle}` : ''}`} valor={l.cantidad} min={0} max={20} onCambio={(n) => cambiarCantidad(l.itemId, l.talle, n)} />}
                />
              ))}
            </Grupo>
            {!t.disponible ? <Aviso tono="error" texto="Hay un producto que se agotó. Sacalo para poder confirmar." /> : null}
          </Seccion>

          <Seccion destacado titulo="Entrega">
            {mostrarEnvio ? <Segmentado
              etiqueta="Entrega"
              valor={carrito.entrega}
              onCambio={(v) => actualizar({ entrega: v })}
              opciones={[
                { valor: 'envio', texto: 'Envío del comercio', icono: 'reparto' },
                { valor: 'retiro', texto: 'Retiro', icono: 'retiro' },
              ]}
            /> : null}
            {carrito.entrega === 'envio' ? (
              <View style={{ gap: espacio[4] }}>
                {guardadas.length > 0 ? (
                  <View style={{ gap: espacio[2] }}>
                    <GrupoChips etiqueta="Tus direcciones">
                      {guardadas.map((d) => (
                        <Chip
                          key={d.id}
                          texto={d.etiqueta}
                          seleccionado={!!guardadaIgual([d], carrito.direccion, carrito.barrio)}
                          onPress={() => {
                            if (!cubreBarrio(local.barriosEnvio, d.barrio)) { setAvisoDir(`${local.nombre} no entrega en ${d.barrio}. Podés retirar en el local o elegir otra dirección.`); return; }
                            setAvisoDir(null);
                            actualizar(paraCarrito(d));
                          }}
                        />
                      ))}
                    </GrupoChips>
                    {avisoDir ? <Aviso tono="alerta" texto={avisoDir} /> : null}
                  </View>
                ) : null}
                <SelectorBarrio
                  valor={carrito.barrio}
                  onCambio={(b) => actualizar({ barrio: b })}
                  opciones={local.barriosEnvio}
                  etiqueta="Barrio de entrega"
                  error={intentado && sinBarrio ? 'Elegí el barrio para que sepamos si llega el envío.' : null}
                />
                <Campo
                  etiqueta="Calle y altura"
                  valor={carrito.direccion}
                  onCambio={(v) => actualizar({ direccion: v })}
                  placeholder="Ej.: Bv. Santa Fe 1234"
                  autoComplete="street-address"
                  maxLength={120}
                  error={intentado && sinDireccion ? 'Escribí la calle y la altura para que el repartidor llegue.' : null}
                  testID="direccion"
                />
                <Campo
                  etiqueta="Piso, timbre o referencia (opcional)"
                  valor={carrito.referencia}
                  onCambio={(v) => actualizar({ referencia: v })}
                  placeholder="Ej.: casa con rejas verdes"
                  maxLength={120}
                />
                {carrito.direccion.trim().length >= 5 && carrito.barrio && !guardadaIgual(guardadas, carrito.direccion, carrito.barrio) && guardadas.length < 10 ? (
                  nombreDir === null ? (
                    <Boton texto="Guardar esta dirección" variante="fantasma" onPress={() => setNombreDir(guardadas.length === 0 ? 'Casa' : '')} />
                  ) : (
                    <View style={{ gap: espacio[2] }}>
                      <Campo etiqueta="Nombre para guardarla" valor={nombreDir} onCambio={setNombreDir} maxLength={30} placeholder="Ej.: Casa" />
                      {guardarDir.isError ? <Aviso tono="error" texto={mensajeDeError(guardarDir.error)} /> : null}
                      <View style={{ flexDirection: 'row', gap: espacio[2] }}>
                        <Boton
                          texto="Guardar"
                          cargando={guardarDir.isPending}
                          deshabilitado={nombreDir.trim().length === 0}
                          onPress={() => guardarDir.mutate({ id: null, borrador: { etiqueta: nombreDir.trim(), barrio: carrito.barrio, direccion: carrito.direccion.trim(), referencia: carrito.referencia.trim() }, predeterminada: guardadas.length === 0 }, { onSuccess: () => setNombreDir(null) })}
                        />
                        <Boton texto="Ahora no" variante="fantasma" onPress={() => setNombreDir(null)} />
                      </View>
                    </View>
                  )
                ) : null}
                {guardadas.length > 0 ? <Boton texto="Administrar mis direcciones" variante="fantasma" onPress={() => router.push('/direcciones')} /> : null}
              </View>
            ) : (
              <Fila icono="retiro" titulo="Retirás en el local" detalle={local.puntoRetiro} />
            )}
          </Seccion>

          {config?.cupones === false ? null : <Seccion titulo="Cupón">
            {aplicado ? (
              <View style={{ gap: espacio[2] }}>
                <Aviso tono="ok" texto={`${aplicado.nombre}: descuenta ${formatPesos(aplicado.descuento)}.`} />
                <Boton texto="Quitar cupón" variante="fantasma" onPress={() => { setCupon(null); setCodigo(''); validar.reset(); }} />
              </View>
            ) : (
              <View style={{ gap: espacio[2] }}>
                <Campo etiqueta="¿Tenés un cupón?" valor={codigo} onCambio={(v) => { setCodigo(v); validar.reset(); }} autoCapitalize="characters" maxLength={24} placeholder="Escribí el código" />
                {aplicablesEn(misCupones?.disponibles ?? [], local.id).length > 0 ? (
                  <GrupoChips etiqueta="Tus cupones para este local">
                    {aplicablesEn(misCupones?.disponibles ?? [], local.id).map((c) => (
                      <Chip key={c.codigo} texto={c.codigo} seleccionado={codigo.trim().toUpperCase() === c.codigo} onPress={() => { setCodigo(c.codigo); validar.reset(); }} />
                    ))}
                  </GrupoChips>
                ) : null}
                {validar.isError ? <Aviso tono="error" texto={mensajeDeError(validar.error)} /> : null}
                <Boton
                  texto="Aplicar cupón"
                  variante="secundario"
                  cargando={validar.isPending}
                  deshabilitado={codigo.trim().length < 3 || sinSesion}
                  onPress={() => validar.mutate({ codigo: codigo.trim(), carrito: { ...carrito, lineas } }, { onSuccess: (r) => setCupon({ codigo: r.codigo, nombre: r.nombre, descuento: r.descuento, clave: claveCarrito }) })}
                />
              </View>
            )}
          </Seccion>}

        </View>
        <View style={[s.resumen, escritorio && s.resumenEscritorio, { backgroundColor: c.superficie, borderColor: c.linea }]}>
          <Seccion destacado sinMargen titulo="Resumen del pedido">
            <View style={{ gap: espacio[2] }}>
              <FilaImporte etiqueta="Productos" valor={t.comida} />
              {carrito.entrega === 'envio' ? <FilaImporte etiqueta={recargo > 1 ? 'Envío (con recargo)' : 'Envío del comercio'} valor={envioFinal} /> : null}
              {servicio > 0 ? <FilaImporte etiqueta="Tarifa de servicio" valor={servicio} /> : null}
              {aplicado ? <FilaImporte etiqueta="Descuento por cupón" valor={aplicado.descuento} descuento /> : null}
            </View>
            <View style={[s.total, { borderTopColor: c.linea }]}>
              <Texto variante="enfasis">Total</Texto>
              <Precio valor={totalFinal} grande />
            </View>
            <Texto variante="nota" tono="terciario">
              {carrito.entrega === 'retiro' ? 'Pagás en efectivo al retirar.' : `Pagás en efectivo al recibir. Llega en ${local.demora.min} a ${local.demora.max} minutos.`} Al confirmar, el total se calcula con los precios vigentes del local.
            </Texto>
            {escritorio ? <View style={s.confirmar}>{confirmarPedido}</View> : null}
          </Seccion>
        </View>
      </View>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  cuerpo: { gap: espacio[6] },
  columnas: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio[8] },
  detalle: { flex: 1, minWidth: 0 },
  resumen: { padding: espacio[4], borderRadius: radio.lg, borderWidth: 1 },
  resumenEscritorio: { flexBasis: 340, marginTop: espacio[8], padding: espacio[5] },
  total: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: espacio[3], borderTopWidth: 1, paddingTop: espacio[3] },
  confirmar: { gap: espacio[2], marginTop: espacio[2] },
});

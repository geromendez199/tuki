import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Campo, Contador, Segmentado } from '@tuki/core/src/ui/Controles';
import { SelectorBarrio } from '@tuki/core/src/ui/SelectorBarrio';
import { Aviso, EstadoCarga, EstadoVacio, Precio } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { FilaImporte } from '@tuki/core/src/ui/pedidos';
import { tactil } from '@tuki/core/src/ui/tactil';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useCatalogo, useConfigPedido, useCrearPedido, useValidarCupon } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { useCarrito } from '@tuki/core/src/state/carrito';
import { calcularTotales } from '@tuki/core/src/domain/totales';
import { estaAbierto, proximaApertura } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import { envioConRecargo, recargoTotal, tarifaServicio } from '@tuki/core/src/domain/plataforma';


export default function CarritoPantalla() {
  const router = useRouter();
  const ahora = useAhora();
  const { data: locales, isLoading } = useCatalogo();
  const { carrito, intentoId, actualizar, vaciar } = useCarrito();
  const { estado: sesion, reintentar } = useSesion();
  const crear = useCrearPedido();
  const validar = useValidarCupon();
  const [intentado, setIntentado] = useState(false);
  const [codigo, setCodigo] = useState('');
  // El descuento depende de lo que hay en el carrito: si cambia, hay que volver a validarlo.
  const [cupon, setCupon] = useState<{ codigo: string; nombre: string; descuento: number; clave: string } | null>(null);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const local = carrito ? locales?.find((l) => l.id === carrito.localId) : undefined;
  const config = useConfigPedido(local?.id, carrito?.entrega === 'envio' && carrito.barrio ? carrito.barrio : undefined).data;
  const lineas = carrito?.lineas.filter((l) => l.cantidad > 0) ?? [];
  const claveCarrito = JSON.stringify([carrito?.localId, lineas, carrito?.entrega]);
  const aplicado = cupon && cupon.clave === claveCarrito ? cupon : null;

  // El barrio lo elige la persona entre los que cubre el local; si quedó uno viejo que ya no cubre, se limpia.
  // Si el local cubre un solo barrio, se completa solo. La propina queda en cero.
  useEffect(() => {
    if (!carrito || !local) return;
    const cubre = local.barriosEnvio.includes(carrito.barrio);
    const unico = local.barriosEnvio.length === 1 ? local.barriosEnvio[0] : '';
    if ((!cubre && carrito.barrio !== unico) || carrito.propina !== 0) {
      actualizar({ barrio: cubre ? carrito.barrio : unico, propina: 0 });
    }
  }, [carrito, local, actualizar]);

  if (isLoading) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Tu pedido" onVolver={volver} />}>
        <EstadoCarga />
      </Pantalla>
    );
  }
  if (!carrito || !local || lineas.length === 0) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Tu pedido" onVolver={volver} />}>
        <EstadoVacio
          icono="comida"
          titulo="Tu pedido está vacío"
          texto="Elegí un local y sumá lo que quieras, o dejá que te armemos una cena."
          accion={<Boton texto="Armar una cena" ancho onPress={() => router.replace('/cena')} />}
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
  const abierto = estaAbierto(local.horario, ahora);
  const sinDireccion = carrito.entrega === 'envio' && carrito.direccion.trim().length < 5;
  const sinBarrio = carrito.entrega === 'envio' && !carrito.barrio;
  const sinSesion = sesion.tipo === 'sin_sesion';
  const bloqueado = !abierto || (!t.cubreBarrio && !sinBarrio) || !t.disponible || sinSesion || sesion.tipo === 'cargando';
  const bloqueadoConfig = bloqueado || sinEnvio || sinEfectivo;

  const cambiarCantidad = (itemId: string, cantidad: number) =>
    actualizar({ lineas: carrito.lineas.map((l) => (l.itemId === itemId ? { ...l, cantidad } : l)).filter((l) => l.cantidad > 0) });

  const confirmar = () => {
    setIntentado(true);
    if (sinDireccion || sinBarrio || bloqueadoConfig || !intentoId) return;
    crear.mutate(
      { carrito: { ...carrito, lineas }, intentoId, cupon: aplicado?.codigo },
      {
        onSuccess: (pedido) => {
          tactil.exito();
          vaciar();
          router.replace(`/pedido/${pedido.id}`);
        },
        onError: () => tactil.error(),
      },
    );
  };

  return (
    <Pantalla
      barra={<BarraSuperior titulo="Tu pedido" subtitulo={local.nombre} onVolver={volver} />}
      pie={
        <Pie>
          {crear.isError ? <Aviso tono="error" texto={mensajeDeError(crear.error)} /> : null}
          <Boton
            texto={crear.isPending ? 'Enviando pedido…' : `Confirmar pedido · ${formatPesos(totalFinal)}`}
            cargando={crear.isPending}
            deshabilitado={bloqueadoConfig}
            ancho
            onPress={confirmar}
            ayuda={`Se envía a ${local.nombre}. Pagás en efectivo.`}
            testID="confirmar-pedido"
          />
        </Pie>
      }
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
          <Aviso tono="alerta" titulo={`${local.nombre} está cerrado`} texto={`Abre ${proximaApertura(local.horario, ahora) ?? 'pronto'}. Tu pedido queda guardado.`} />
        </View>
      ) : null}

      <Seccion titulo="Productos">
        <Grupo>
          {t.lineas.map((l) => (
            <Fila
              key={l.itemId}
              titulo={l.nombre}
              detalle={`${formatPesos(l.precio)} c/u`}
              derecha={<Contador etiqueta={l.nombre} valor={l.cantidad} min={0} max={20} onCambio={(n) => cambiarCantidad(l.itemId, n)} />}
            />
          ))}
        </Grupo>
        {!t.disponible ? <Aviso tono="error" texto="Hay un producto que se agotó. Sacalo para poder confirmar." /> : null}
      </Seccion>

      <Seccion titulo="Entrega">
        <Segmentado
          etiqueta="Entrega"
          valor={carrito.entrega}
          onCambio={(v) => actualizar({ entrega: v })}
          opciones={[
            { valor: 'envio', texto: 'Envío', icono: 'reparto' },
            { valor: 'retiro', texto: 'Retiro', icono: 'retiro' },
          ]}
        />
        {carrito.entrega === 'envio' ? (
          <View style={{ gap: espacio[4] }}>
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

      <Seccion titulo="Total">
        <View style={{ gap: espacio[2] }}>
          <FilaImporte etiqueta="Productos" valor={t.comida} />
          <FilaImporte etiqueta={carrito.entrega === 'retiro' ? 'Retiro' : recargo > 1 ? 'Envío (con recargo)' : 'Envío'} valor={envioFinal} />
          {servicio > 0 ? <FilaImporte etiqueta="Tarifa de servicio" valor={servicio} /> : null}
          {aplicado ? <FilaImporte etiqueta="Descuento por cupón" valor={aplicado.descuento} descuento /> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: espacio[3] }}>
          <Texto variante="enfasis">Pagás en efectivo</Texto>
          <Precio valor={totalFinal} grande resaltar />
        </View>
        <Texto variante="nota" tono="terciario">
          {carrito.entrega === 'retiro' ? 'Pagás al retirar.' : `Pagás al recibir. Llega en ${local.demora.min} a ${local.demora.max} minutos.`} Al confirmar, el total se calcula con los precios vigentes del local.
        </Texto>
      </Seccion>
    </Pantalla>
  );
}

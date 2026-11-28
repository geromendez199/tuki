// Ficha del local: encabezado compacto (estado, mapa, logo, datos y acciones rápidas), buscador,
// filtros en una fila y productos en grilla con foto. Horario, envío y contacto quedan plegados al final.
import { jerarquiaCategorias, SEPARADOR_CATEGORIA } from '@tuki/core/src/domain/categorias';
import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton, BotonIcono } from '@tuki/core/src/ui/Boton';
import { Campo, Chip } from '@tuki/core/src/ui/Controles';
import { Icon, type IconName } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { MapaLocal } from '@tuki/core/src/ui/MapaLocal';
import { TarjetaPlato } from '@tuki/core/src/ui/TarjetaPlato';
import { TarjetaProducto } from '@tuki/core/src/ui/TarjetaProducto';
import { espacio, PUNTO_ESCRITORIO, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { useAlternarFavorito, useCatalogo, useCategoriasLocal, useFavoritos, useMenuLocal, useProductos } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { compartir, urlActual } from '@tuki/core/src/ui/compartir';
import { usePedidoLocal } from '@tuki/core/src/state/pedidoLocal';
import { estaAbierto, proximaApertura, textoHorario } from '@tuki/core/src/domain/clock';
import { pausaActiva, recibePedidos, textoPausa } from '@tuki/core/src/domain/horarios';
import { tieneEnvioPropio } from '@tuki/core/src/domain/direcciones';
import { formatPesos } from '@tuki/core/src/domain/money';
import { horarioLineas } from '@tuki/core/src/domain/horario';
import { esGastronomia } from '@tuki/core/src/domain/rubros';
import { enlaceContacto, enlaceWhatsappConTexto, mensajeConsulta } from '@tuki/core/src/domain/contacto';
import type { Local, MenuItem } from '@tuki/core/src/domain/types';

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function FichaLocal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTema();
  const ahora = useAhora();
  const { width } = useWindowDimensions();
  const { data: locales, isLoading, error, refetch } = useCatalogo();
  const { userId } = useSesion();
  const favoritos = useFavoritos();
  const alternarFav = useAlternarFavorito();
  const [avisoCompartir, setAvisoCompartir] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [categoriaElegida, setCategoriaElegida] = useState<string | null>(null);
  const [soloVegetariano, setSoloVegetariano] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [texto, setTexto] = useState('');
  const [infoAbierta, setInfoAbierta] = useState(false);

  // La búsqueda espera a que la persona deje de escribir: cada cambio es una consulta al servidor.
  useEffect(() => {
    const t = setTimeout(() => setTexto(normalizar(busqueda.trim())), 300);
    return () => clearTimeout(t);
  }, [busqueda]);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const local = locales?.find((l) => l.id === id);
  const { deEsteLocal, otroLocalId, cantidadDe, fijar, empezarAca } = usePedidoLocal(local);
  // La carta llega por páginas, filtrada por el servidor. Los productos del pedido se piden aparte.
  const carta = useMenuLocal(id, { categoria: categoriaElegida, texto, vegetariano: soloVegetariano });
  const categoriasLocal = useCategoriasLocal(id).data ?? [];
  const productosCarrito = useProductos((deEsteLocal?.lineas ?? []).map((l) => l.itemId));
  const mostrados: MenuItem[] = carta.data?.pages.flatMap((p) => p.items) ?? [];
  const totalFiltrado = carta.data?.pages[0]?.total ?? 0;

  if (isLoading) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Cargando" onVolver={volver} />}>
        <EstadoCarga />
      </Pantalla>
    );
  }
  if (!local) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Local" onVolver={volver} />}>
        {error ? (
          <EstadoError error={error} onReintentar={() => refetch()} />
        ) : (
          <EstadoVacio icono="tienda" titulo="Este local ya no está" texto="Puede que se haya dado de baja. Volvé al inicio para ver los que hay." />
        )}
      </Pantalla>
    );
  }

  const otroLocal = otroLocalId ? locales?.find((l) => l.id === otroLocalId) : undefined;
  const abierto = recibePedidos(local, estaAbierto, ahora);
  const unidades = deEsteLocal?.lineas.reduce((a, l) => a + l.cantidad, 0) ?? 0;
  const precioDe = (itemId: string) => productosCarrito.data?.find((p) => p.id === itemId)?.precio ?? 0;
  const subtotal = deEsteLocal?.lineas.reduce((a, l) => a + precioDe(l.itemId) * l.cantidad, 0) ?? 0;
  const agregar = (itemId: string, cantidad: number) => {
    if (fijar(itemId, cantidad) === 'otro_local') setPendiente(itemId);
  };
  // Con talles, la cantidad se elige en el producto (talle por talle): la tarjeta lleva a la ficha del plato.
  const cambiarDe = (m: MenuItem) => (m.talles && m.talles.length > 0 ? () => router.push(`/plato/${m.id}`) : (n: number) => agregar(m.id, n));

  const llamar = local.contactos?.find((ct) => ct.tipo === 'telefono');
  const whatsapp = local.contactos?.find((ct) => ct.tipo === 'whatsapp');
  const lineasHorario = horarioLineas(local.horario);
  const ubicacion = local.ubicacion;
  const direccion = local.referencia.trim() || local.puntoRetiro.trim();
  const esFavorito = (favoritos.data ?? []).includes(local.id);
  const productosTotal = local.productosTotal ?? 0;
  const categorias = categoriasLocal.map((x) => x.categoria);
  const jerarquia = jerarquiaCategorias(categorias);
  const principalElegida = categoriaElegida ? categoriaElegida.split(SEPARADOR_CATEGORIA)[0] : null;
  const grupoElegido = jerarquia.find((g) => g.nombre === principalElegida) ?? null;
  const hayVegetarianos = categoriasLocal.some((x) => x.vegetarianos > 0);
  const conFotos = mostrados.filter((m) => m.imagen).length >= mostrados.length / 2;
  const columnas = width >= PUNTO_ESCRITORIO ? 4 : width >= 700 ? 3 : 2;
  const estado = pausaActiva(local.pausadoHasta, ahora) ? textoPausa(local.pausadoHasta!, ahora) : abierto ? textoHorario(local.horario, ahora) : `Cerrado · abre ${proximaApertura(local.horario, ahora) ?? 'pronto'}`;
  const meta = [
    local.rubro,
    // "Solo retiro" solo aplica si el local vende productos (un negocio de servicios no retira nada).
    tieneEnvioPropio(local) ? `Envío propio ${formatPesos(local.envio)}` : productosTotal > 0 ? 'Solo retiro' : null,
    tieneEnvioPropio(local) ? `${local.demora.min}–${local.demora.max} min` : null,
  ].filter(Boolean).join(' · ');

  const compartirLocal = async () => {
    const r = await compartir(local.nombre, urlActual());
    setAvisoCompartir(r === 'copiado' ? 'Copiamos el enlace para que lo pegues donde quieras.' : r === 'no_disponible' ? 'No se pudo compartir desde este dispositivo.' : null);
  };

  const filas: MenuItem[][] = [];
  for (let i = 0; i < mostrados.length; i += columnas) filas.push(mostrados.slice(i, i + columnas));

  return (
    <Pantalla
      barra={
        <BarraSuperior
          titulo={local.nombre}
          onVolver={volver}
          derecha={
            <View style={{ flexDirection: 'row', gap: espacio[2] }}>
              {userId ? (
                <BotonIcono icono="favorito" etiqueta={esFavorito ? `Quitar ${local.nombre} de favoritos` : `Guardar ${local.nombre} en favoritos`} variante={esFavorito ? 'primario' : 'secundario'} onPress={() => alternarFav.mutate(local.id)} />
              ) : null}
              <BotonIcono icono="compartir" etiqueta={`Compartir ${local.nombre}`} onPress={compartirLocal} />
            </View>
          }
        />
      }
      pie={
        unidades > 0 ? (
          <Pie>
            <Boton texto={`Ver pedido · ${unidades} ${unidades === 1 ? 'producto' : 'productos'} · ${formatPesos(subtotal)}`} iconoFinal="flecha" ancho onPress={() => router.push('/carrito')} />
          </Pie>
        ) : undefined
      }
    >
      <View style={{ paddingTop: espacio[3], gap: espacio[3] }}>
        <View
          accessibilityRole="text"
          style={{ backgroundColor: abierto ? c.marcaSuave : c.superficieHundida, borderRadius: radio.sm, paddingVertical: espacio[1], paddingHorizontal: espacio[3], alignItems: 'center' }}
        >
          <Texto variante="etiqueta" tono={abierto ? 'marca' : 'secundario'}>{estado}</Texto>
        </View>

        {ubicacion ? <MapaLocal lat={ubicacion.lat} lng={ubicacion.lng} nombre={local.nombre} alto={168} /> : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3] }}>
          {local.logo && local.logoRedondo ? (
            // Logo circular: sin recuadro, recortado en círculo.
            <Image source={{ uri: local.logo }} accessible={false} resizeMode="cover" style={{ width: 64, height: 64, borderRadius: 32 }} />
          ) : (
          <View style={{ width: 64, height: 64, borderRadius: radio.md, backgroundColor: c.superficie, borderWidth: 1, borderColor: c.linea, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {local.logo ? (
              <Image source={{ uri: local.logo }} accessible={false} resizeMode="contain" style={{ width: 60, height: 60 }} />
            ) : (
              <Icon name={esGastronomia(local.rubro) ? 'comida' : 'tienda'} size={28} color={c.marca} />
            )}
          </View>
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <Texto variante="titulo" accessibilityRole="header">{local.nombre}</Texto>
            <Texto variante="nota" tono="secundario">{meta}</Texto>
            {direccion ? <Texto variante="nota" tono="secundario">{direccion}</Texto> : null}
            {local.ficticio ? <Insignia texto="Comercio de prueba" tono="alerta" /> : null}
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
          {local.servicios && local.servicios.length > 0 && local.reservaTurnos !== false ? <Accion icono="persona" texto="Pedir turno" principal onPress={() => router.push(`/turno/${local.servicios![0].id}`)} /> : null}
          {whatsapp ? <Accion icono="whatsapp" texto="WhatsApp" onPress={() => Linking.openURL(enlaceContacto(whatsapp))} /> : null}
          {llamar ? <Accion icono="telefono" texto="Llamar" onPress={() => Linking.openURL(enlaceContacto(llamar))} /> : null}
          {ubicacion ? (
            <Accion icono="lugar" texto="Cómo llegar" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${ubicacion.lat},${ubicacion.lng}`)} />
          ) : null}
          <Accion icono="reloj" texto={infoAbierta ? 'Ocultar info' : 'Horario e info'} onPress={() => setInfoAbierta(!infoAbierta)} />
        </View>
        {infoAbierta ? <InfoLocal local={local} lineasHorario={lineasHorario} /> : null}
        {avisoCompartir ? <Aviso tono="info" texto={avisoCompartir} /> : null}
        {alternarFav.isError ? <Aviso tono="error" texto={mensajeDeError(alternarFav.error)} /> : null}
      </View>

      {pendiente && otroLocal ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso
            tono="alerta"
            titulo={`Ya tenés un pedido armado en ${otroLocal.nombre}`}
            texto="Cada pedido es de un solo local. Si seguís, reemplazamos ese pedido por uno nuevo acá."
            accion={
              <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
                <Boton texto="Empezar uno nuevo acá" onPress={() => { empezarAca(pendiente); setPendiente(null); }} />
                <Boton texto="Ver el anterior" variante="secundario" onPress={() => router.push('/carrito')} />
              </View>
            }
          />
        </View>
      ) : null}

      {productosTotal > 0 || !local.servicios?.length ? (<>
      <View style={{ marginTop: espacio[5], gap: espacio[3] }}>
        {productosTotal > 8 ? (
          <Campo
            etiqueta={esGastronomia(local.rubro) ? 'Buscar en el menú' : 'Buscar productos'}
            valor={busqueda}
            onCambio={setBusqueda}
            placeholder={esGastronomia(local.rubro) ? 'Pizza, empanadas…' : 'Nombre o marca'}
            autoCapitalize="none"
          />
        ) : null}
        {grupoElegido && grupoElegido.hijos.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espacio[2], paddingRight: espacio[4] }} accessibilityLabel={`Subcategorías de ${grupoElegido.nombre}`}>
            <Chip texto={`Todo ${grupoElegido.nombre}`} seleccionado={categoriaElegida === grupoElegido.ruta} onPress={() => setCategoriaElegida(grupoElegido.ruta)} />
            {grupoElegido.hijos.map((h) => (
              <Chip key={h.ruta} texto={h.nombre} seleccionado={categoriaElegida === h.ruta} onPress={() => setCategoriaElegida(h.ruta)} />
            ))}
          </ScrollView>
        ) : null}
        {categorias.length > 1 || hayVegetarianos ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espacio[2], paddingRight: espacio[4] }} accessibilityLabel="Filtros de productos">
            {categorias.length > 1 ? <Chip texto="Todos" seleccionado={categoriaElegida === null} onPress={() => setCategoriaElegida(null)} /> : null}
            {jerarquia.map((g) => (
              <Chip key={g.ruta} texto={g.nombre} seleccionado={principalElegida === g.nombre} onPress={() => setCategoriaElegida(g.ruta)} />
            ))}
            {hayVegetarianos ? <Chip texto="Solo vegetariano" conmutador seleccionado={soloVegetariano} onPress={() => setSoloVegetariano(!soloVegetariano)} /> : null}
          </ScrollView>
        ) : null}
      </View>

      <Seccion destacado titulo={`${esGastronomia(local.rubro) ? 'Menú' : 'Productos'} · ${totalFiltrado}`}>
        {carta.isPending ? (
          <EstadoCarga etiqueta="Cargando productos" />
        ) : carta.isError ? (
          <EstadoError error={carta.error} onReintentar={() => carta.refetch()} />
        ) : totalFiltrado === 0 ? (
          <EstadoVacio
            icono="buscar"
            titulo="No encontramos productos"
            texto="Probá con otra palabra o sacá algún filtro."
            accion={busqueda || categoriaElegida || soloVegetariano ? <Boton texto="Limpiar filtros" variante="secundario" ancho onPress={() => {
              setBusqueda('');
              setCategoriaElegida(null);
              setSoloVegetariano(false);
            }} /> : undefined}
          />
        ) : conFotos ? (
          <View style={{ gap: espacio[5] }}>
            {filas.map((fila, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: espacio[3], alignItems: 'flex-start' }}>
                {fila.map((m) => (
                  <TarjetaProducto key={m.id} item={m} recortarFoto={esGastronomia(local.rubro)} cantidad={cantidadDe(m.id)} onAbrir={() => router.push(`/plato/${m.id}`)} onCambiar={cambiarDe(m)} />
                ))}
                {Array.from({ length: columnas - fila.length }, (_, k) => <View key={`v${k}`} style={{ flex: 1 }} />)}
              </View>
            ))}
          </View>
        ) : (
          <View style={{ gap: espacio[3] }}>
            {mostrados.map((m) => (
              <TarjetaPlato key={m.id} item={m} cantidad={cantidadDe(m.id)} onAbrir={() => router.push(`/plato/${m.id}`)} onCambiar={cambiarDe(m)} />
            ))}
          </View>
        )}
        {carta.hasNextPage ? (
          <Boton
            texto={carta.isFetchingNextPage ? 'Cargando…' : `Ver más productos (${totalFiltrado - mostrados.length})`}
            variante="secundario"
            ancho
            cargando={carta.isFetchingNextPage}
            onPress={() => carta.fetchNextPage()}
          />
        ) : null}
      </Seccion>
      </>) : null}

      {local.servicios && local.servicios.length > 0 && local.reservaTurnos !== false ? (
        <Seccion titulo="Turnos">
          <Grupo>
            {local.servicios.map((sv) => (
              <Fila
                key={sv.id}
                icono="persona"
                titulo={sv.nombre}
                detalle={`${sv.duracionMin} min · ${sv.precio != null ? formatPesos(sv.precio) : 'Consultar precio'}`}
                etiquetaAccesible={`Reservar turno: ${sv.nombre}`}
                onPress={() => router.push(`/turno/${sv.id}`)}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}

      {/* Negocios que no toman turnos online: el servicio se consulta por WhatsApp y día y horario se acuerdan ahí. */}
      {local.servicios && local.servicios.length > 0 && local.reservaTurnos === false ? (
        <Seccion titulo="Servicios">
          <Grupo>
            {local.servicios.map((sv) => (
              <Fila
                key={sv.id}
                icono={whatsapp ? 'whatsapp' : 'persona'}
                titulo={sv.nombre}
                detalle={sv.precio != null ? formatPesos(sv.precio) : 'Consultar precio'}
                etiquetaAccesible={whatsapp ? `Consultar ${sv.nombre} por WhatsApp` : sv.nombre}
                onPress={whatsapp ? () => Linking.openURL(enlaceWhatsappConTexto(whatsapp.valor, mensajeConsulta(sv.nombre))) : undefined}
              />
            ))}
          </Grupo>
          <Texto variante="nota" tono="secundario">
            {whatsapp ? 'Tocá un servicio para escribirle por WhatsApp: ahí acordás día, horario y precio.' : 'Consultá día, horario y precio directamente con el negocio.'}
          </Texto>
        </Seccion>
      ) : null}

    </Pantalla>
  );
}

// Acción rápida compacta: ícono y texto corto en una sola línea, alto táctil de 48 px.
function Accion({ icono, texto, onPress, principal }: { icono: IconName; texto: string; onPress: () => void; principal?: boolean }) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      accessibilityRole="button"
      accessibilityLabel={texto}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: espacio[2],
          height: TOQUE_MIN,
          paddingHorizontal: espacio[4],
          borderRadius: radio.pill,
          borderWidth: 1,
          borderColor: principal ? c.marca : c.linea,
          backgroundColor: principal ? c.marca : c.superficie,
        },
        pressed && { opacity: 0.88 },
        foco && ({ outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' } as ViewStyle),
      ]}
    >
      <Icon name={icono} size={18} color={principal ? c.sobreMarca : c.texto} />
      <Texto variante="etiqueta" tono={principal ? 'sobreMarca' : 'principal'}>{texto}</Texto>
    </Pressable>
  );
}

// Panel de información compacto: horario, envío/retiro/pago, contactos y mapa en un solo bloque, sin tarjetas apiladas.
function InfoLocal({ local, lineasHorario }: { local: Local; lineasHorario: { dias: string; horas: string }[] }) {
  const { c } = useTema();
  const datos: { icono: IconName; texto: string }[] = [
    tieneEnvioPropio(local)
      ? { icono: 'reparto', texto: `Envío propio ${formatPesos(local.envio)} · ${local.demora.min}–${local.demora.max} min · ${local.barriosEnvio.length === 39 ? 'toda la ciudad' : `${local.barriosEnvio.length} barrios`}` }
      : { icono: 'reparto', texto: 'Sin envío: solo retiro' },
    { icono: 'retiro', texto: `Retiro: ${local.puntoRetiro}` },
    { icono: 'pago', texto: 'Pago en efectivo al recibir o retirar' },
  ];
  return (
    <View style={{ borderWidth: 1, borderColor: c.linea, borderRadius: radio.lg, backgroundColor: c.superficie, padding: espacio[4], gap: espacio[4] }}>
      <View style={{ gap: espacio[1] }}>
        <Texto variante="etiqueta">Horario</Texto>
        {lineasHorario.map((l) => (
          <View key={`${l.dias}-${l.horas}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espacio[3] }}>
            <Texto variante="nota" tono="secundario" style={{ flexShrink: 1 }}>{l.dias}</Texto>
            <Texto variante="nota" tabular>{l.horas}</Texto>
          </View>
        ))}
      </View>

      <View style={{ gap: espacio[2] }}>
        {datos.map((d) => (
          <View key={d.texto} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2] }}>
            <Icon name={d.icono} size={16} color={c.texto2} />
            <Texto variante="nota" style={{ flex: 1 }}>{d.texto}</Texto>
          </View>
        ))}
      </View>

      {local.contactos && local.contactos.length > 0 ? (
        <View>
          <Texto variante="etiqueta">Contacto</Texto>
          {local.contactos.map((ct) => (
            <Pressable
              key={ct.titulo}
              onPress={() => Linking.openURL(enlaceContacto(ct))}
              accessibilityRole="link"
              accessibilityLabel={`${ct.titulo}: ${ct.texto}`}
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: espacio[2], minHeight: TOQUE_MIN, borderBottomWidth: 1, borderColor: c.linea }, pressed && { opacity: 0.7 }]}
            >
              <Icon name={ct.tipo === 'telefono' ? 'telefono' : ct.tipo === 'whatsapp' ? 'whatsapp' : 'web'} size={16} color={c.marca} />
              <Texto variante="nota" style={{ flex: 1 }} numberOfLines={1}>{ct.titulo}</Texto>
              <Texto variante="nota" tono="secundario" tabular numberOfLines={1} style={{ flexShrink: 1 }}>{ct.texto}</Texto>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Texto variante="nota" tono="terciario">
        Datos de {local.fuente.toLowerCase()} · actualizados el {local.verificadoEl.split('-').reverse().join('/')}
      </Texto>
    </View>
  );
}


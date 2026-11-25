import React, { useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila, Pie } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { useAhora } from '@tuki/core/src/ui/useAhora';
import { PortadaLocal } from '@tuki/core/src/ui/PortadaLocal';
import { MapaLocal } from '@tuki/core/src/ui/MapaLocal';
import { TarjetaPlato } from '@tuki/core/src/ui/TarjetaPlato';
import { espacio, radio } from '@tuki/core/src/ui/tokens';
import { useAlternarFavorito, useCatalogo, useFavoritos } from '@tuki/core/src/backend/consultas';
import { useSesion } from '@tuki/core/src/backend/sesion';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { compartir, urlActual } from '@tuki/core/src/ui/compartir';
import { usePedidoLocal } from '@tuki/core/src/state/pedidoLocal';
import { estaAbierto, proximaApertura, textoHorario } from '@tuki/core/src/domain/clock';
import { formatPesos } from '@tuki/core/src/domain/money';
import { horarioLineas } from '@tuki/core/src/domain/horario';
import { esGastronomia } from '@tuki/core/src/domain/rubros';
import { enlaceContacto } from '@tuki/core/src/domain/contacto';

export default function FichaLocal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTema();
  const ahora = useAhora();
  const { data: locales, isLoading, error, refetch } = useCatalogo();
  const { userId } = useSesion();
  const favoritos = useFavoritos();
  const alternarFav = useAlternarFavorito();
  const [avisoCompartir, setAvisoCompartir] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [categoriaElegida, setCategoriaElegida] = useState<string | null>(null);
  const [soloVegetariano, setSoloVegetariano] = useState(false);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const local = locales?.find((l) => l.id === id);
  const { deEsteLocal, otroLocalId, cantidadDe, fijar, empezarAca } = usePedidoLocal(local);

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
  const abierto = estaAbierto(local.horario, ahora);
  const unidades = deEsteLocal?.lineas.reduce((a, l) => a + l.cantidad, 0) ?? 0;
  const subtotal = deEsteLocal?.lineas.reduce((a, l) => a + (local.menu.find((m) => m.id === l.itemId)?.precio ?? 0) * l.cantidad, 0) ?? 0;

  const agregar = (itemId: string, cantidad: number) => {
    if (fijar(itemId, cantidad) === 'otro_local') setPendiente(itemId);
  };

  const llamar = local.contactos?.find((c) => c.tipo === 'telefono');
  const whatsapp = local.contactos?.find((c) => c.tipo === 'whatsapp');
  const otros = local.contactos?.filter((c) => c.tipo === 'web') ?? [];
  const lineasHorario = horarioLineas(local.horario);

  const esFavorito = (favoritos.data ?? []).includes(local.id);
  const categorias = [...new Set(local.menu.map((m) => m.categoria).filter((c): c is string => !!c))];

  return (
    <Pantalla
      barra={<BarraSuperior titulo={local.nombre} subtitulo={local.rubro} onVolver={volver} />}
      pie={
        unidades > 0 ? (
          <Pie>
            <Boton
              texto={`Ver pedido · ${unidades} ${unidades === 1 ? 'producto' : 'productos'} · ${formatPesos(subtotal)}`}
              iconoFinal="flecha"
              ancho
              onPress={() => router.push('/carrito')}
            />
          </Pie>
        ) : undefined
      }
    >
      <View style={{ paddingTop: espacio[4], gap: espacio[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3] }}>
          {local.logo ? (
            <Image
              source={{ uri: local.logo }}
              accessibilityLabel={`Logo de ${local.nombre}`}
              accessible
              resizeMode="contain"
              style={{ width: 72, height: 72, borderRadius: radio.lg, backgroundColor: c.superficieHundida }}
            />
          ) : null}
          <View style={{ flex: 1, gap: espacio[2] }}>
            <Insignia texto={abierto ? 'Abierto ahora' : 'Cerrado ahora'} tono={abierto ? 'ok' : 'neutro'} />
            <Texto variante="nota" tono="secundario">
              {abierto ? textoHorario(local.horario, ahora) : proximaApertura(local.horario, ahora) ?? 'Cerrado por ahora'}
            </Texto>
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
          {local.servicios && local.servicios.length > 0 ? (
            <Boton texto="Pedir turno" icono="persona" onPress={() => router.push(`/turno/${local.servicios![0].id}`)} />
          ) : null}
          {llamar ? <Boton texto="Llamar" icono="telefono" variante="secundario" onPress={() => Linking.openURL(enlaceContacto(llamar))} /> : null}
          {whatsapp ? <Boton texto="WhatsApp" icono="whatsapp" variante="secundario" onPress={() => Linking.openURL(enlaceContacto(whatsapp))} /> : null}
          {local.ubicacion ? (
            <Boton
              texto="Cómo llegar"
              icono="lugar"
              variante="secundario"
              onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${local.ubicacion!.lat},${local.ubicacion!.lng}`)}
            />
          ) : null}
          {userId ? (
            <Boton
              texto={esFavorito ? 'Guardado en favoritos' : 'Guardar'}
              icono="favorito"
              variante="secundario"
              onPress={() => alternarFav.mutate(local.id)}
            />
          ) : null}
          <Boton
            texto="Compartir"
            icono="compartir"
            variante="secundario"
            onPress={async () => {
              const r = await compartir(local.nombre, urlActual());
              setAvisoCompartir(r === 'copiado' ? 'Copiamos el enlace para que lo pegues donde quieras.' : r === 'no_disponible' ? 'No se pudo compartir desde este dispositivo.' : null);
            }}
          />
        </View>
        {avisoCompartir ? <Aviso tono="info" texto={avisoCompartir} /> : null}
        {alternarFav.isError ? <Aviso tono="error" texto={mensajeDeError(alternarFav.error)} /> : null}

        {local.ubicacion ? (
          <MapaLocal lat={local.ubicacion.lat} lng={local.ubicacion.lng} nombre={local.nombre} />
        ) : (
          <PortadaLocal id={local.id} alto={140} />
        )}
      </View>

      <Seccion titulo="Horario de atención">
        <Grupo>
          {lineasHorario.map((l) => (
            <Fila key={`${l.dias}-${l.horas}`} icono="reloj" titulo={l.dias} valor={l.horas} />
          ))}
        </Grupo>
        {local.ficticio ? <Insignia texto="Comercio de prueba" tono="alerta" /> : null}
      </Seccion>

      <Seccion titulo="Envío y pago">
        <Grupo>
          <Fila
            icono="reparto"
            titulo={local.barriosEnvio.length ? `Envío a ${local.barriosEnvio.join(', ')}` : 'Sin envío'}
            detalle={local.barriosEnvio.length ? `${formatPesos(local.envio)} · llega en ${local.demora.min} a ${local.demora.max} min` : undefined}
          />
          <Fila icono="retiro" titulo="Retiro en el local" detalle={local.puntoRetiro} />
          <Fila icono="pago" titulo="Pago en efectivo" detalle="Pagás al recibir o al retirar. Todavía no hay pago con tarjeta." />
        </Grupo>
      </Seccion>

      {local.contactos && local.contactos.length > 0 ? (
        <Seccion titulo="Teléfonos y web">
          <Grupo>
            {local.contactos.map((ct) => (
              <Fila
                key={ct.titulo}
                icono={ct.tipo === 'telefono' ? 'telefono' : ct.tipo === 'whatsapp' ? 'whatsapp' : 'web'}
                titulo={ct.titulo}
                detalle={ct.texto}
                etiquetaAccesible={`${ct.titulo}: ${ct.texto}`}
                onPress={() => Linking.openURL(enlaceContacto(ct))}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}

      {local.servicios && local.servicios.length > 0 ? (
        <Seccion titulo="Turnos">
          <Grupo>
            {local.servicios.map((sv) => (
              <Fila
                key={sv.id}
                icono="persona"
                titulo={sv.nombre}
                detalle={`${sv.duracionMin} min · ${sv.precio != null ? formatPesos(sv.precio) : 'Consultar precio'}${sv.descripcion ? `\n${sv.descripcion}` : ''}`}
                etiquetaAccesible={`Reservar turno: ${sv.nombre}`}
                onPress={() => router.push(`/turno/${sv.id}`)}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}

      {pendiente && otroLocal ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso
            tono="alerta"
            titulo={`Ya tenés un pedido armado en ${otroLocal.nombre}`}
            texto="Cada pedido es de un solo local. Si seguís, reemplazamos ese pedido por uno nuevo acá."
            accion={
              <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
                <Boton
                  texto="Empezar uno nuevo acá"
                  onPress={() => {
                    empezarAca(pendiente);
                    setPendiente(null);
                  }}
                />
                <Boton texto="Ver el anterior" variante="secundario" onPress={() => router.push('/carrito')} />
              </View>
            }
          />
        </View>
      ) : null}

      <Seccion titulo={esGastronomia(local.rubro) ? 'Menú' : 'Productos'}>
        {local.menu.some((m) => m.vegetariano) ? (
          <GrupoChips etiqueta="Preferencias" acciones>
            <Chip texto="Solo vegetariano" seleccionado={soloVegetariano} onPress={() => setSoloVegetariano(!soloVegetariano)} />
          </GrupoChips>
        ) : null}
        {categorias.length > 1 ? (
          <GrupoChips etiqueta="Filtrar por categoría">
            <Chip texto="Todos" seleccionado={categoriaElegida === null} onPress={() => setCategoriaElegida(null)} />
            {categorias.map((c) => (
              <Chip key={c} texto={c} seleccionado={categoriaElegida === c} onPress={() => setCategoriaElegida(c)} />
            ))}
          </GrupoChips>
        ) : null}
        <View style={{ gap: espacio[3] }}>
          {local.menu.filter((m) => (categoriaElegida === null || m.categoria === categoriaElegida) && (!soloVegetariano || m.vegetariano)).map((m) => (
            <TarjetaPlato
              key={m.id}
              item={m}
              cantidad={cantidadDe(m.id)}
              onAbrir={() => router.push(`/plato/${m.id}`)}
              onCambiar={(n) => agregar(m.id, n)}
            />
          ))}
        </View>
      </Seccion>

      <Texto variante="nota" tono="terciario">
        Datos de {local.fuente.toLowerCase()} · actualizados el {local.verificadoEl.split('-').reverse().join('/')}
      </Texto>
    </Pantalla>
  );
}

import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion } from '@tuki/core/src/ui/Estructura';
import { Aviso, EstadoCarga, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { PuertaSesion } from '@tuki/core/src/ui/ConSesion';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { useCatalogo, useReservarTurno, useTurnosLibres } from '@tuki/core/src/backend/consultas';
import { mensajeDeError } from '@tuki/core/src/backend/errores';
import { formatPesos } from '@tuki/core/src/domain/money';
import { enlaceWhatsappConTexto, mensajeConsulta, mensajeTurno } from '@tuki/core/src/domain/contacto';
import { miPerfil } from '@tuki/core/src/backend/api';
import { useSesion } from '@tuki/core/src/backend/sesion';

const ZONA = 'America/Argentina/Buenos_Aires';
const fDia = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: ZONA });
const fDiaLargo = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONA });
const fHora = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONA });
const claveDia = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: ZONA });

export default function ReservarTurno() {
  return (
    <PuertaSesion que="tus turnos">
      <Reserva />
    </PuertaSesion>
  );
}

function Reserva() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTema();
  const { data: locales, isLoading } = useCatalogo();
  const local = locales?.find((l) => l.servicios?.some((s) => s.id === id));
  const servicio = local?.servicios?.find((s) => s.id === id);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const libres = useTurnosLibres(servicio?.id);
  const reservar = useReservarTurno();
  const [dia, setDia] = useState<string | null>(null);
  const [elegido, setElegido] = useState<string | null>(null);
  const [confirmado, setConfirmado] = useState<string | null>(null);
  const { userId } = useSesion();
  const perfil = useQuery({ queryKey: ['perfil', userId], queryFn: miPerfil, enabled: !!userId });

  const dias = useMemo(() => {
    const m = new Map<string, string>();
    for (const l of libres.data ?? []) {
      const k = claveDia(l.inicio);
      if (!m.has(k)) m.set(k, l.inicio);
    }
    return [...m.entries()];
  }, [libres.data]);

  if (isLoading) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Turno" onVolver={volver} />}>
        <EstadoCarga />
      </Pantalla>
    );
  }
  if (!local || !servicio) {
    return (
      <Pantalla barra={<BarraSuperior titulo="Turno" onVolver={volver} />}>
        <EstadoVacio icono="servicio" titulo="Este servicio ya no está" texto="Volvé al local para ver lo que hay." />
      </Pantalla>
    );
  }

  // Negocio que no toma turnos online (por ejemplo, si alguien entra con un enlace viejo).
  if (local.reservaTurnos === false) {
    const ws = local.contactos?.find((ct) => ct.tipo === 'whatsapp');
    return (
      <Pantalla barra={<BarraSuperior titulo={servicio.nombre} subtitulo={local.nombre} onVolver={volver} />}>
        <EstadoVacio
          icono="persona"
          titulo={`${local.nombre} no toma turnos por Tuki`}
          texto="Escribile por WhatsApp para acordar día, horario y precio."
          accion={ws ? <Boton texto="Consultar por WhatsApp" icono="whatsapp" ancho onPress={() => Linking.openURL(enlaceWhatsappConTexto(ws.valor, mensajeConsulta(servicio.nombre)))} /> : undefined}
        />
      </Pantalla>
    );
  }

  const diaActual = dia ?? dias[0]?.[0] ?? null;
  const horarios = (libres.data ?? []).filter((l) => claveDia(l.inicio) === diaActual);
  const elegidoIso = elegido ? (libres.data ?? []).find((l) => l.inicio === elegido)?.inicio ?? null : null;

  if (confirmado) {
    // El negocio se entera por WhatsApp: el mensaje queda escrito y la persona lo envía (Tuki no manda WhatsApp solo).
    const whatsapp = local.contactos?.find((ct) => ct.tipo === 'whatsapp');
    const quien = perfil.data ? `${perfil.data.nombre} ${perfil.data.apellido}` : null;
    const aviso = whatsapp
      ? enlaceWhatsappConTexto(whatsapp.valor, mensajeTurno({ quien, servicio: servicio.nombre, dia: fDiaLargo.format(new Date(confirmado)), hora: fHora.format(new Date(confirmado)) }))
      : null;
    return (
      <Pantalla barra={<BarraSuperior titulo="Turno reservado" onVolver={volver} />}>
        <View style={{ paddingTop: espacio[6], gap: espacio[3] }}>
          <Texto variante="display">Listo, tu turno está reservado</Texto>
          <Texto variante="cuerpo" tono="secundario">
            {servicio.nombre} en {local.nombre}, {fDiaLargo.format(new Date(confirmado))} a las {fHora.format(new Date(confirmado))}.
          </Texto>
          <Texto variante="nota" tono="secundario">
            Podés cancelarlo desde Actividad hasta 1 hora antes.
          </Texto>
        </View>
        <View style={{ gap: espacio[3], paddingTop: espacio[4] }}>
          {aviso ? (
            <Boton texto={`Avisar a ${local.nombre} por WhatsApp`} icono="whatsapp" ancho onPress={() => Linking.openURL(aviso)} ayuda="Se abre WhatsApp con el mensaje escrito; lo enviás vos." />
          ) : null}
          <Boton texto="Ver mis turnos" variante={aviso ? 'secundario' : 'primario'} ancho onPress={() => router.replace('/actividad')} />
        </View>
      </Pantalla>
    );
  }

  const confirmar = async () => {
    if (!elegidoIso) return;
    try {
      await reservar.mutateAsync({ servicioId: servicio.id, inicio: elegidoIso });
      setConfirmado(elegidoIso);
    } catch {
      setElegido(null);
    }
  };

  return (
    <Pantalla barra={<BarraSuperior titulo={servicio.nombre} subtitulo={local.nombre} onVolver={volver} />}>
      <View style={{ paddingTop: espacio[4], gap: espacio[3] }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
          <Insignia texto={`${servicio.duracionMin} min`} />
          <Insignia texto={servicio.precio != null ? formatPesos(servicio.precio) : 'Consultar precio'} />
        </View>
        {servicio.descripcion ? <Texto variante="cuerpo">{servicio.descripcion}</Texto> : null}
      </View>

      <Seccion titulo="Elegí el día">
        {libres.isLoading ? <EstadoCarga etiqueta="Buscando horarios" /> : null}
        {libres.error ? <Aviso tono="error" texto={mensajeDeError(libres.error)} /> : null}
        {!libres.isLoading && !libres.error && dias.length === 0 ? (
          <EstadoVacio icono="reloj" titulo="No hay horarios libres esta semana" texto="Probá más tarde: se liberan turnos a medida que pasan los días." />
        ) : null}
        {dias.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Días disponibles" contentContainerStyle={{ gap: espacio[2] }}>
            {dias.map(([k, iso]) => {
              const sel = k === diaActual;
              return (
                <Pressable
                  key={k}
                  onPress={() => {
                    setDia(k);
                    setElegido(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  style={{
                    minHeight: TOQUE_MIN,
                    paddingHorizontal: espacio[4],
                    justifyContent: 'center',
                    borderRadius: radio.pill,
                    borderWidth: 1,
                    borderColor: sel ? c.marca : c.lineaFuerte,
                    backgroundColor: sel ? c.marcaSuave : c.superficie,
                  }}
                >
                  <Texto variante="enfasis" tono={sel ? 'marca' : 'principal'}>
                    {fDia.format(new Date(iso))}
                  </Texto>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </Seccion>

      {horarios.length > 0 ? (
        <Seccion titulo="Elegí la hora">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] }}>
            {horarios.map((h) => {
              const sel = h.inicio === elegido;
              return (
                <Pressable
                  key={h.inicio}
                  onPress={() => setElegido(h.inicio)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  accessibilityLabel={`${fHora.format(new Date(h.inicio))}`}
                  style={{
                    minWidth: 84,
                    minHeight: TOQUE_MIN,
                    paddingHorizontal: espacio[3],
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: radio.md,
                    borderWidth: 1,
                    borderColor: sel ? c.marca : c.lineaFuerte,
                    backgroundColor: sel ? c.marca : c.superficie,
                  }}
                >
                  <Texto variante="enfasis" tabular tono={sel ? 'sobreMarca' : 'principal'}>
                    {fHora.format(new Date(h.inicio))}
                  </Texto>
                </Pressable>
              );
            })}
          </View>
        </Seccion>
      ) : null}

      {elegidoIso ? (
        <View style={{ marginTop: espacio[4] }}>
          <Aviso
            tono="info"
            titulo={`${servicio.nombre}: ${fDiaLargo.format(new Date(elegidoIso))} a las ${fHora.format(new Date(elegidoIso))}`}
            texto={`${local.nombre}. Duración ${servicio.duracionMin} min.`}
            accion={<Boton texto="Confirmar turno" ancho cargando={reservar.isPending} onPress={confirmar} />}
          />
          {reservar.isError ? <Aviso tono="error" texto={mensajeDeError(reservar.error)} /> : null}
        </View>
      ) : null}
    </Pantalla>
  );
}

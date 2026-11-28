// Turnos del local: próximos y de la última semana. Para confirmar, el negocio le escribe al cliente por WhatsApp.
import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pantalla, BarraSuperior, Seccion, Grupo, Fila } from '@tuki/core/src/ui/Estructura';
import { EstadoCarga, EstadoError, EstadoVacio, Insignia } from '@tuki/core/src/ui/Estados';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Texto } from '@tuki/core/src/ui/Texto';
import { espacio } from '@tuki/core/src/ui/tokens';
import { useComercioTurnos } from '@tuki/core/src/backend/consultas';
import { enlaceWhatsappConTexto } from '@tuki/core/src/domain/contacto';
import type { TurnoComercio } from '@tuki/core/src/backend/api';
import { useLocal } from '../../comercio/contexto';

const ZONA = 'America/Argentina/Buenos_Aires';
const fTurno = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONA });

export default function TurnosComercio() {
  const router = useRouter();
  const { localId, localNombre } = useLocal();
  const q = useComercioTurnos(localId);
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/comercio/resumen'));
  const ahora = Date.now();
  const proximos = (q.data ?? []).filter((t) => t.estado === 'reservado' && new Date(t.fin).getTime() > ahora);
  const resto = (q.data ?? []).filter((t) => !(t.estado === 'reservado' && new Date(t.fin).getTime() > ahora)).reverse();

  return (
    <Pantalla barra={<BarraSuperior titulo="Turnos" subtitulo={localNombre ?? undefined} onVolver={volver} />}>
      {!localId ? <EstadoVacio icono="tienda" titulo="Sin local vinculado" texto="Vinculá tu local desde Cuenta." /> : null}
      {localId && q.isLoading ? <EstadoCarga etiqueta="Cargando turnos" /> : null}
      {q.error && !q.data ? <EstadoError error={q.error} onReintentar={() => q.refetch()} /> : null}
      {q.data && q.data.length === 0 ? (
        <EstadoVacio icono="persona" titulo="Todavía no hay turnos" texto="Cuando alguien reserve uno de tus servicios en Tuki, aparece acá." />
      ) : null}

      {proximos.length > 0 ? (
        <Seccion titulo={`Próximos · ${proximos.length}`}>
          <View style={{ gap: espacio[3] }}>
            {proximos.map((t) => <TarjetaTurno key={t.id} t={t} negocio={localNombre ?? 'el negocio'} />)}
          </View>
        </Seccion>
      ) : null}

      {resto.length > 0 ? (
        <Seccion titulo="Últimos 7 días">
          <Grupo>
            {resto.map((t) => (
              <Fila
                key={t.id}
                icono="persona"
                titulo={`${t.servicio}${t.cliente ? ` · ${t.cliente}` : ''}`}
                detalle={`${fTurno.format(new Date(t.inicio))}${t.estado === 'cancelado' ? ' · Cancelado' : ' · Pasado'}`}
              />
            ))}
          </Grupo>
        </Seccion>
      ) : null}
    </Pantalla>
  );
}

function TarjetaTurno({ t, negocio }: { t: TurnoComercio; negocio: string }) {
  const cuando = fTurno.format(new Date(t.inicio));
  const mensaje = `Hola${t.cliente ? ` ${t.cliente.split(' ')[0]}` : ''}, te escribo de ${negocio} por tu turno de ${t.servicio} el ${cuando}. ¡Te esperamos!`;
  return (
    <Grupo>
      <Fila icono="persona" titulo={t.servicio} detalle={cuando} destacado />
      <View style={{ paddingHorizontal: espacio[4], paddingBottom: espacio[4], gap: espacio[3] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2], flexWrap: 'wrap' }}>
          <Texto variante="cuerpo">{t.cliente ?? 'Cliente sin cuenta'}</Texto>
          {t.telefono ? <Texto variante="nota" tono="secundario" tabular>{t.telefono}</Texto> : <Insignia texto="Sin celular" tono="neutro" />}
        </View>
        {t.telefono ? (
          <Boton texto="Escribirle por WhatsApp" icono="whatsapp" variante="secundario" ancho onPress={() => Linking.openURL(enlaceWhatsappConTexto(t.telefono!, mensaje))} />
        ) : (
          <Texto variante="nota" tono="secundario">Reservó sin crear cuenta, así que no tenemos su celular. Si te escribe por WhatsApp, lo vas a reconocer por el servicio y el horario.</Texto>
        )}
      </View>
    </Grupo>
  );
}

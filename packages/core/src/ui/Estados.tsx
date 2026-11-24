import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton } from './Boton';
import { Icon, type IconName } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio, radio } from './tokens';
import { formatPesos } from '../domain/money';
import { formatHora, formatRelativo } from '../domain/clock';
import { aErrorTuki } from '../backend/errores';
import type { Evento } from '../domain/types';

type TonoAviso = 'info' | 'alerta' | 'error' | 'ok';

// ---------------------------------------------------------------- Aviso en línea
export function Aviso({
  tono = 'info',
  titulo,
  texto,
  accion,
}: {
  tono?: TonoAviso;
  titulo?: string;
  texto: string;
  accion?: React.ReactNode;
}) {
  const { c } = useTema();
  const m = {
    info: { fondo: c.marcaSuave, color: c.sobreMarcaSuave, icono: 'info' as IconName, t: 'marca' as const },
    alerta: { fondo: c.alertaSuave, color: c.alerta, icono: 'alerta' as IconName, t: 'alerta' as const },
    error: { fondo: c.errorSuave, color: c.error, icono: 'alerta' as IconName, t: 'error' as const },
    ok: { fondo: c.okSuave, color: c.ok, icono: 'ok' as IconName, t: 'ok' as const },
  }[tono];
  return (
    <View
      style={[s.aviso, { backgroundColor: m.fondo }]}
      accessibilityRole={tono === 'error' || tono === 'alerta' ? 'alert' : undefined}
      accessibilityLiveRegion={tono === 'error' ? 'assertive' : 'polite'}
    >
      <Icon name={m.icono} size={20} color={m.color} />
      <View style={{ flex: 1, gap: 2 }}>
        {titulo ? (
          <Texto variante="enfasis" tono={m.t}>
            {titulo}
          </Texto>
        ) : null}
        <Texto variante="nota" tono="principal">
          {texto}
        </Texto>
        {accion ? <View style={{ marginTop: espacio[2], alignItems: 'flex-start' }}>{accion}</View> : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- Vacío, carga y error
export function EstadoVacio({ icono, titulo, texto, accion }: { icono: IconName; titulo: string; texto: string; accion?: React.ReactNode }) {
  const { c } = useTema();
  return (
    <View style={s.vacio}>
      <View style={[s.vacioIcono, { backgroundColor: c.superficieHundida }]}>
        <Icon name={icono} size={28} color={c.texto2} />
      </View>
      <Texto variante="titulo" centrado>
        {titulo}
      </Texto>
      <Texto variante="cuerpo" tono="secundario" centrado style={{ maxWidth: 420 }}>
        {texto}
      </Texto>
      {accion ? <View style={{ marginTop: espacio[3], alignSelf: 'stretch' }}>{accion}</View> : null}
    </View>
  );
}

export function EstadoCarga({ filas = 3, etiqueta = 'Cargando' }: { filas?: number; etiqueta?: string }) {
  const { c } = useTema();
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={etiqueta} style={{ gap: espacio[3], paddingVertical: espacio[4] }}>
      {Array.from({ length: filas }).map((_, i) => (
        <View key={i} style={{ gap: espacio[2] }}>
          <View style={[s.hueso, { width: '62%', backgroundColor: c.superficieHundida }]} />
          <View style={[s.hueso, { width: '38%', height: 12, backgroundColor: c.superficieHundida }]} />
        </View>
      ))}
    </View>
  );
}

export function EstadoError({ error, onReintentar }: { error: unknown; onReintentar?: () => void }) {
  const e = aErrorTuki(error);
  return (
    <EstadoVacio
      icono={e.tipo === 'sin_conexion' ? 'sinConexion' : 'alerta'}
      titulo={e.tipo === 'sin_conexion' ? 'Sin conexión' : 'No pudimos cargar esto'}
      texto={e.message}
      accion={onReintentar ? <Boton texto="Reintentar" icono="reiniciar" variante="secundario" ancho onPress={onReintentar} /> : undefined}
    />
  );
}

// ---------------------------------------------------------------- Insignia de estado (punto + texto, nunca solo color)
export function Insignia({ texto, tono = 'neutro' }: { texto: string; tono?: 'neutro' | 'marca' | 'ok' | 'alerta' | 'error' }) {
  const { c } = useTema();
  const m = {
    neutro: { fondo: c.superficieHundida, punto: c.texto3, t: 'secundario' as const },
    marca: { fondo: c.marcaSuave, punto: c.sobreMarcaSuave, t: 'marca' as const },
    ok: { fondo: c.okSuave, punto: c.ok, t: 'ok' as const },
    alerta: { fondo: c.alertaSuave, punto: c.alerta, t: 'alerta' as const },
    error: { fondo: c.errorSuave, punto: c.error, t: 'error' as const },
  }[tono];
  return (
    <View style={[s.insignia, { backgroundColor: m.fondo }]}>
      <View style={[s.punto, { backgroundColor: m.punto }]} />
      <Texto variante="micro" tono={m.t}>
        {texto}
      </Texto>
    </View>
  );
}

// ---------------------------------------------------------------- Precio (con marcador amarillo opcional, rasgo de marca)
export function Precio({ valor, grande, resaltar, tachado }: { valor: number; grande?: boolean; resaltar?: boolean; tachado?: boolean }) {
  const { c } = useTema();
  return (
    <View style={{ alignSelf: 'flex-start' }}>
      {resaltar ? <View style={[s.marcador, { backgroundColor: c.resaltado }]} /> : null}
      <Texto
        variante={grande ? 'display' : 'enfasis'}
        tabular
        style={tachado ? { textDecorationLine: 'line-through' } : undefined}
        accessibilityLabel={formatPesos(valor)}
      >
        {formatPesos(valor)}
      </Texto>
    </View>
  );
}

// ---------------------------------------------------------------- Progreso por pasos
export function ProgresoPasos({ total, actual, etiqueta }: { total: number; actual: number; etiqueta: string }) {
  const { c } = useTema();
  return (
    <View
      style={s.progreso}
      accessibilityRole="progressbar"
      accessibilityLabel={etiqueta}
      accessibilityValue={{ min: 0, max: total - 1, now: actual }}
    >
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[s.segmento, { backgroundColor: i <= actual ? c.marca : c.linea }]} />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- Línea de tiempo de eventos
export function LineaTiempo({ eventos }: { eventos: Evento[] }) {
  const { c } = useTema();
  const ahora = new Date();
  const lista = [...eventos].reverse(); // lo más reciente arriba
  return (
    <View>
      {lista.map((e, i) => {
        const primero = i === 0;
        return (
          <View key={`${e.at}-${i}`} style={s.evento}>
            <View style={s.rail}>
              <View style={[s.nodo, { backgroundColor: primero ? c.marca : c.superficie, borderColor: primero ? c.marca : c.lineaFuerte }]} />
              {i < lista.length - 1 ? <View style={[s.trazo, { backgroundColor: c.linea }]} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: espacio[4], gap: 2 }}>
              <Texto variante={primero ? 'enfasis' : 'cuerpo'}>{e.texto}</Texto>
              <Texto variante="nota" tono="terciario">
                {e.autor} · {formatRelativo(new Date(e.at), ahora)}
              </Texto>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function horaDe(iso: string): string {
  return formatHora(new Date(iso));
}

const s = StyleSheet.create({
  aviso: { flexDirection: 'row', gap: espacio[3], padding: espacio[4], borderRadius: radio.md, alignItems: 'flex-start' },
  vacio: { alignItems: 'center', gap: espacio[2], paddingVertical: espacio[10], paddingHorizontal: espacio[4] },
  vacioIcono: { width: 56, height: 56, borderRadius: radio.lg, alignItems: 'center', justifyContent: 'center', marginBottom: espacio[2] },
  hueso: { height: 16, borderRadius: radio.sm },
  insignia: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: espacio[2] + 2,
    paddingVertical: 4,
    borderRadius: radio.pill,
  },
  punto: { width: 7, height: 7, borderRadius: 4 },
  marcador: { position: 'absolute', left: -4, right: -4, bottom: 3, height: '42%', borderRadius: 3 },
  progreso: { flexDirection: 'row', gap: 4 },
  segmento: { flex: 1, height: 6, borderRadius: 3 },
  evento: { flexDirection: 'row', gap: espacio[3] },
  rail: { width: 14, alignItems: 'center' },
  nodo: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, marginTop: 6 },
  trazo: { width: 2, flex: 1, marginTop: 2 },
});

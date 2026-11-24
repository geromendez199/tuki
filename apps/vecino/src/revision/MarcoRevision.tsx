// Marco de desarrollo para Chrome: centra un teléfono de 360/390/412 px y deja la herramienta Revisión afuera.
// En pantalla angosta el teléfono ocupa todo el ancho y Revisión se abre bajo demanda.
import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { usePathname, useRouter, type Href } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Icon } from '@tuki/core/src/ui/Icon';
import { Boton, Chip, Insignia, Aviso } from '@tuki/core/src/ui/componentes';
import { color, font, radius, space, TOQUE_MIN } from '@tuki/core/src/ui/theme';
import { useOps } from '@tuki/core/src/state/OpsProvider';
import { useRevision, textoMejoras, type Ancho, type Nota } from './RevisionProvider';
import { formatFechaHora } from '@tuki/core/src/domain/clock';
import { ETIQUETA_ESTADO, siguientePaso } from '@tuki/core/src/domain/operaciones';
import type { Actor, Caso } from '@tuki/core/src/domain/types';

const ANCHO_PANEL = 330;
const UMBRAL_ANCHA = 980;
const ANCHOS: Ancho[] = [360, 390, 412, 'disponible'];
const ROLES: { id: Actor; texto: string }[] = [
  { id: 'vecino', texto: 'Vecino' },
  { id: 'comercio', texto: 'Comercio' },
  { id: 'atencion', texto: 'Atención' },
];
const ESCENARIOS_PENDIENTES = ['Sucursales con stock distinto', 'Talle por confirmar', 'Turno o cancha', 'Presupuesto de arreglo', 'Lugar cultural', 'Feria que cambió de lugar'];

export function MarcoRevision({ children }: { children: React.ReactNode }) {
  // Revisión es herramienta de desarrollo: se muestra en dev o cuando el build la habilita (EXPO_PUBLIC_REVISION=1).
  if (Platform.OS !== 'web') return <>{children}</>;
  if (!(__DEV__ || process.env.EXPO_PUBLIC_REVISION === '1')) return <>{children}</>;
  return <MarcoWeb>{children}</MarcoWeb>;
}

function MarcoWeb({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const { ancho, abierto, setAbierto } = useRevision();
  const ancha = width >= UMBRAL_ANCHA;
  const panelW = ancha ? (abierto ? ANCHO_PANEL : 44) : 0;
  const disponible = Math.max(280, width - panelW - (ancha ? 40 : 0));
  const telefono = ancho === 'disponible' ? disponible : Math.min(ancho, disponible);

  return (
    <View style={[w.raiz, { flexDirection: ancha ? 'row' : 'column', height }]}>
      <View style={[w.centro, ancha && { paddingVertical: 16 }]}>
        <View
          style={[
            w.telefono,
            { width: telefono, height: ancha ? height - 32 : height },
            ancha && w.telefonoMarco,
          ]}
          testID="telefono-revision"
        >
          {children}
        </View>
      </View>

      {ancha ? (
        <View style={[w.panelLateral, { width: panelW }]}>
          {abierto ? <PanelRevision /> : null}
          {!abierto ? (
            <Pressable
              onPress={() => setAbierto(true)}
              accessibilityRole="button"
              accessibilityLabel="Abrir Revisión"
              style={w.pestana}
            >
              <Icon name="nota" size={20} color="#FFFFFF" />
              <Text style={w.pestanaTexto}>Revisión</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <>
          {abierto ? (
            <View style={w.hojaFondo}>
              <Pressable style={StyleSheet.absoluteFill} onPress={() => setAbierto(false)} accessibilityLabel="Cerrar Revisión" />
              <View style={[w.hoja, { maxHeight: height * 0.82 }]}>
                <PanelRevision />
              </View>
            </View>
          ) : (
            <Pressable
              onPress={() => setAbierto(true)}
              accessibilityRole="button"
              accessibilityLabel="Abrir Revisión"
              style={w.flotante}
            >
              <Icon name="nota" size={20} color="#FFFFFF" />
              <Text style={w.flotanteTexto}>Revisión</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

type Seccion = 'pantallas' | 'escenarios' | 'reloj' | 'notas';

function PanelRevision() {
  const { ancho, setAncho, setAbierto, notas, agregarNota, alternarNota } = useRevision();
  const { state, dispatch, now } = useOps();
  const pathname = usePathname();
  const router = useRouter();
  const [seccion, setSeccion] = React.useState<Seccion>('pantallas');
  const [confirmarReinicio, setConfirmarReinicio] = React.useState(false);
  const [textoNota, setTextoNota] = React.useState('');
  const [filtro, setFiltro] = React.useState<'todas' | 'pendiente' | 'resuelta'>('pendiente');
  const [copiado, setCopiado] = React.useState<string | null>(null);
  const [copiaManual, setCopiaManual] = React.useState<string | null>(null);
  const [avisoNota, setAvisoNota] = React.useState<string | null>(null);

  const ir = (ruta: string) => router.navigate(ruta as Href);
  const escenarioNombre = state.scenario === 'cena' ? 'Cena para tres' : 'Reclamo de la tarta';
  const contexto = { pantalla: pathname, escenario: escenarioNombre, rol: state.actor, ancho };

  const pantallas: { t: string; p: string }[] = [
    { t: 'Inicio', p: '/' },
    { t: '¿Qué pedimos? · cena para tres', p: '/cena' },
    { t: 'Propuesta · Pizzería Demo Roca', p: '/propuesta/prop-roca' },
    { t: 'Propuesta · Cocina Demo Yrigoyen', p: '/propuesta/prop-yrigoyen' },
    { t: 'Actividad', p: '/actividad' },
    { t: 'Ayuda', p: '/ayuda' },
    { t: 'Tiendas (próximo corte)', p: '/proximo?titulo=Tiendas' },
    { t: 'Servicios (próximo corte)', p: '/proximo?titulo=Servicios' },
    ...state.pedidos.flatMap((p) => [
      { t: `Pedido ${p.id} · ${p.localNombre}`, p: `/pedido/${p.id}` },
      { t: `Ayuda con ${p.id}`, p: `/ayuda/${p.id}` },
    ]),
    ...state.casos.map((c) => ({ t: `Reclamo ${c.id}`, p: `/caso/${c.id}` })),
  ];

  const notasVisibles = notas.filter((n) => filtro === 'todas' || n.estado === filtro);
  const pendientes = notas.filter((n) => n.estado === 'pendiente').length;

  const copiar = async () => {
    const texto = textoMejoras(notas);
    try {
      const ok = await Clipboard.setStringAsync(texto);
      if (ok) {
        setCopiaManual(null);
        setCopiado(`Copiado · ${pendientes} mejoras pendientes`);
        return;
      }
      throw new Error('sin permiso');
    } catch {
      setCopiado(null);
      setCopiaManual(texto);
    }
  };

  const abrirContexto = (n: Nota) => {
    ir(n.pantalla);
    setAncho(n.ancho);
    if (ROLES.some((r) => r.id === n.rol)) dispatch({ tipo: 'FIJAR_ACTOR', actor: n.rol as Actor });
    setAvisoNota(
      n.escenario === escenarioNombre
        ? `Abierta en ${n.pantalla} · ${n.ancho === 'disponible' ? 'ancho disponible' : `${n.ancho} px`}`
        : `Esta nota es del escenario «${n.escenario}». Cargalo desde Escenarios para reproducirla.`,
    );
  };

  const accionAtencion = (c: Caso) => {
    switch (c.estado) {
      case 'abierto':
        return { texto: 'Tomar caso', accion: { tipo: 'TOMAR_CASO' as const, casoId: c.id } };
      case 'en_atencion':
        return c.solucion
          ? null
          : { texto: `Aplicar ${c.solicitud === 'reposicion' ? 'reposición' : 'reintegro'} autorizado`, accion: { tipo: 'APLICAR_SOLUCION' as const, casoId: c.id } };
      case 'reposicion_prometida':
        return { texto: 'Registrar reposición entregada', accion: { tipo: 'CONFIRMAR_REPOSICION' as const, casoId: c.id } };
      case 'reintegro_solicitado':
        return { texto: 'Acreditar reintegro (simulado)', accion: { tipo: 'ACREDITAR_REINTEGRO' as const, casoId: c.id } };
      default:
        return null;
    }
  };

  const pedidoActivo = state.pedidos.find((p) => siguientePaso(p) !== null);
  const casoActivo = state.casos.find((c) => c.estado !== 'resuelto');

  return (
    <View style={w.panel}>
      <View style={w.panelCabecera}>
        <View style={{ flex: 1 }}>
          <Text style={font.h3}>Revisión</Text>
          <Text style={font.micro}>Solo desarrollo · simulado</Text>
        </View>
        <Pressable onPress={() => setAbierto(false)} accessibilityRole="button" accessibilityLabel="Cerrar Revisión" style={w.cerrar}>
          <Icon name="cerrar" size={20} />
        </Pressable>
      </View>

      <View style={w.anchos}>
        {ANCHOS.map((a) => (
          <Chip key={String(a)} texto={a === 'disponible' ? 'Disponible' : `${a}`} seleccionado={ancho === a} onPress={() => setAncho(a)} />
        ))}
      </View>

      <View style={w.secciones}>
        {(
          [
            ['pantallas', 'Pantallas'],
            ['escenarios', 'Escenarios'],
            ['reloj', 'Actor y reloj'],
            ['notas', `Notas (${pendientes})`],
          ] as [Seccion, string][]
        ).map(([id, t]) => (
          <Chip key={id} texto={t} seleccionado={seccion === id} onPress={() => setSeccion(id)} />
        ))}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={w.cuerpo} keyboardShouldPersistTaps="handled">
        {seccion === 'pantallas' ? (
          <View style={{ gap: space.xs }}>
            <Text style={font.chico}>Índice de pantallas. Tocá para ir.</Text>
            {pantallas.map((x) => (
              <Pressable
                key={x.p}
                onPress={() => ir(x.p)}
                accessibilityRole="link"
                accessibilityLabel={`Ir a ${x.t}`}
                style={({ pressed }) => [w.fila, pressed && { opacity: 0.8 }, pathname === x.p.split('?')[0] && w.filaActiva]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={font.texto}>{x.t}</Text>
                  <Text style={font.micro}>{x.p}</Text>
                </View>
                <Icon name="flecha" size={18} color={color.muted} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {seccion === 'escenarios' ? (
          <View style={{ gap: space.sm }}>
            <Text style={font.chico}>Escenario activo: <Text style={{ fontWeight: '800', color: color.ink }}>{escenarioNombre}</Text></Text>
            <Boton
              texto="Cargar cena para tres"
              icono="comida"
              variante="secundario"
              ancho
              onPress={() => {
                dispatch({ tipo: 'CARGAR_ESCENARIO', scenario: 'cena' });
                ir('/cena');
              }}
            />
            <Boton
              texto="Cargar reclamo de la tarta"
              icono="reclamo"
              variante="secundario"
              ancho
              onPress={() => {
                dispatch({ tipo: 'CARGAR_ESCENARIO', scenario: 'reclamo' });
                ir('/actividad');
              }}
            />
            <Text style={[font.micro, { marginTop: space.sm }]}>Próximas iteraciones</Text>
            {ESCENARIOS_PENDIENTES.map((t) => (
              <View key={t} style={w.fila}>
                <Text style={[font.chico, { flex: 1 }]}>{t}</Text>
                <Insignia texto="Pendiente" />
              </View>
            ))}
            <View style={{ height: space.sm }} />
            {confirmarReinicio ? (
              <Aviso
                tono="alerta"
                texto={`¿Restablecer «${escenarioNombre}»? Se borran pedidos, carrito y reclamos de prueba. Tus notas se conservan.`}
              />
            ) : null}
            {confirmarReinicio ? (
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Boton
                    texto="Restablecer"
                    variante="peligro"
                    onPress={() => {
                      dispatch({ tipo: 'CARGAR_ESCENARIO', scenario: state.scenario });
                      setConfirmarReinicio(false);
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Boton texto="Cancelar" variante="secundario" onPress={() => setConfirmarReinicio(false)} />
                </View>
              </View>
            ) : (
              <Boton texto="Restablecer datos del escenario" icono="reiniciar" variante="fantasma" ancho onPress={() => setConfirmarReinicio(true)} />
            )}
          </View>
        ) : null}

        {seccion === 'reloj' ? (
          <View style={{ gap: space.sm }}>
            <Text style={font.micro}>Actor que opera</Text>
            <View style={w.anchos}>
              {ROLES.map((r) => (
                <Chip key={r.id} texto={r.texto} seleccionado={state.actor === r.id} onPress={() => dispatch({ tipo: 'FIJAR_ACTOR', actor: r.id })} />
              ))}
            </View>
            <Text style={font.chico}>
              {state.actor === 'vecino' && 'Vista del vecino: pedir, seguir y reclamar.'}
              {state.actor === 'comercio' && 'Vista del local: avanza la preparación del pedido.'}
              {state.actor === 'atencion' && 'Vista de atención Tuki: toma y resuelve reclamos.'}
            </Text>

            <Text style={[font.micro, { marginTop: space.sm }]}>Reloj de demo · hora de Rafaela</Text>
            <Text style={font.h3}>{formatFechaHora(now)}</Text>
            <View style={w.anchos}>
              <Chip texto="+30 min" seleccionado={false} onPress={() => dispatch({ tipo: 'AVANZAR_RELOJ', minutos: 30 })} />
              <Chip texto="+60 min" seleccionado={false} onPress={() => dispatch({ tipo: 'AVANZAR_RELOJ', minutos: 60 })} />
              <Chip texto="Volver a la base" seleccionado={false} onPress={() => dispatch({ tipo: 'AVANZAR_RELOJ', minutos: -state.clockOffset })} />
            </View>

            <Text style={[font.micro, { marginTop: space.sm }]}>Eventos de prueba</Text>
            {state.actor === 'comercio' ? (
              pedidoActivo ? (
                <Boton
                  texto={`Avanzar ${pedidoActivo.id}: ${ETIQUETA_ESTADO[siguientePaso(pedidoActivo)!]}`}
                  icono="check"
                  ancho
                  onPress={() => dispatch({ tipo: 'AVANZAR_PEDIDO', pedidoId: pedidoActivo.id })}
                />
              ) : (
                <Text style={font.chico}>No hay pedidos en curso.</Text>
              )
            ) : null}
            {state.actor === 'atencion' ? (
              casoActivo && accionAtencion(casoActivo) ? (
                <Boton
                  texto={`${accionAtencion(casoActivo)!.texto} · ${casoActivo.id}`}
                  icono="check"
                  ancho
                  onPress={() => dispatch(accionAtencion(casoActivo)!.accion)}
                />
              ) : (
                <Text style={font.chico}>No hay reclamos que requieran una acción.</Text>
              )
            ) : null}
            {state.actor === 'vecino' ? <Text style={font.chico}>Cambiá a Comercio o Atención para disparar eventos del local o de atención.</Text> : null}
          </View>
        ) : null}

        {seccion === 'notas' ? (
          <View style={{ gap: space.sm }}>
            <Text style={font.micro}>Anotar mejora</Text>
            <View style={w.campoNota}>
              <TextInput
                value={textoNota}
                onChangeText={setTextoNota}
                placeholder="Ej.: agrandar el talle seleccionado en el producto"
                placeholderTextColor="#7A8A84"
                multiline
                accessibilityLabel="Texto de la mejora"
                style={w.campoNotaTexto}
              />
            </View>
            <Text style={font.micro}>Se guarda con: {pathname} · {escenarioNombre} · {state.actor} · {ancho === 'disponible' ? 'disponible' : `${ancho} px`}</Text>
            <Boton
              texto="Anotar mejora"
              icono="nota"
              ancho
              deshabilitado={!textoNota.trim()}
              onPress={() => {
                agregarNota(textoNota, contexto);
                setTextoNota('');
              }}
            />

            <View style={w.anchos}>
              {(['pendiente', 'resuelta', 'todas'] as const).map((f) => (
                <Chip key={f} texto={f === 'pendiente' ? 'Pendientes' : f === 'resuelta' ? 'Resueltas' : 'Todas'} seleccionado={filtro === f} onPress={() => setFiltro(f)} />
              ))}
            </View>

            {avisoNota ? <Aviso texto={avisoNota} tono="ok" /> : null}

            {notasVisibles.length === 0 ? <Text style={font.chico}>Sin notas en este filtro.</Text> : null}
            {notasVisibles.map((n) => (
              <View key={n.id} style={w.nota}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Insignia texto={n.estado === 'pendiente' ? 'Pendiente' : 'Resuelta'} tono={n.estado === 'pendiente' ? 'alerta' : 'ok'} />
                  <Text style={font.micro}>{n.pantalla} · {n.rol}</Text>
                </View>
                <Text style={font.texto}>{n.texto}</Text>
                <Text style={font.micro}>{n.escenario} · {n.ancho === 'disponible' ? 'disponible' : `${n.ancho} px`}</Text>
                <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                  <Boton
                    texto={n.estado === 'pendiente' ? 'Marcar resuelta' : 'Reabrir'}
                    variante="secundario"
                    icono="check"
                    onPress={() => alternarNota(n.id)}
                  />
                  <Boton texto="Abrir contexto" variante="fantasma" icono="flecha" onPress={() => abrirContexto(n)} />
                </View>
              </View>
            ))}

            <Boton
              texto={copiado ? copiado : 'Copiar mejoras pendientes'}
              icono="copiar"
              variante="secundario"
              ancho
              onPress={copiar}
            />
            {copiaManual !== null ? (
              <View style={{ gap: space.xs }}>
                <Aviso tono="alerta" texto="El navegador no permite copiar. Seleccioná el texto y copialo a mano." />
                <TextInput
                  value={copiaManual}
                  multiline
                  editable={false}
                  selectTextOnFocus
                  accessibilityLabel="Texto de mejoras pendientes"
                  style={w.campoNotaTexto}
                />
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const w = StyleSheet.create({
  raiz: { backgroundColor: '#DCE6E0', width: '100%' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', minWidth: 0 },
  telefono: { backgroundColor: color.bg, overflow: 'hidden', maxWidth: '100%' },
  telefonoMarco: {
    borderRadius: 34,
    borderWidth: 10,
    borderColor: '#1B2A25',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
  },
  panelLateral: {
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderColor: color.line,
    overflow: 'hidden',
    alignItems: 'stretch',
  },
  pestana: {
    width: 44,
    minHeight: TOQUE_MIN * 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.brand,
    paddingVertical: space.md,
    gap: space.xs,
    marginTop: 'auto',
    marginBottom: 'auto',
    borderTopLeftRadius: radius.md,
    borderBottomLeftRadius: radius.md,
    alignSelf: 'stretch',
  },
  pestanaTexto: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', transform: [{ rotate: '-90deg' }], width: 80, textAlign: 'center' },
  hojaFondo: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: color.overlay, justifyContent: 'flex-end' },
  hoja: { backgroundColor: '#FFFFFF', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, overflow: 'hidden' },
  flotante: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    minHeight: TOQUE_MIN,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: color.brand,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  flotanteTexto: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  panel: { flex: 1, backgroundColor: '#FFFFFF' },
  panelCabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.lg, paddingBottom: space.sm },
  cerrar: { width: TOQUE_MIN, height: TOQUE_MIN, alignItems: 'center', justifyContent: 'center', borderRadius: TOQUE_MIN / 2, borderWidth: 1, borderColor: color.line },
  anchos: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: space.lg },
  secciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md },
  cuerpo: { padding: space.lg, paddingBottom: space.xxl, gap: space.sm },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: TOQUE_MIN,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
  },
  filaActiva: { borderColor: color.brand, backgroundColor: color.brandSoft },
  campoNota: { borderWidth: 1, borderColor: color.line, borderRadius: radius.md, padding: space.sm },
  campoNotaTexto: { minHeight: 72, fontSize: 15, color: color.ink, textAlignVertical: 'top', padding: space.xs },
  nota: { borderWidth: 1, borderColor: color.line, borderRadius: radius.md, padding: space.md, gap: space.xs, backgroundColor: color.card },
});

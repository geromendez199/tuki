// Revisión: herramienta de desarrollo para Chrome. Centra un teléfono de 360/390/412 px y deja afuera
// el índice de pantallas y las notas de mejora. No simula datos: las pantallas usan el backend real.
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { usePathname, useRouter, type Href } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Icon } from '@tuki/core/src/ui/Icon';
import { Boton } from '@tuki/core/src/ui/Boton';
import { Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import { Aviso, Insignia } from '@tuki/core/src/ui/Estados';
import { Texto } from '@tuki/core/src/ui/Texto';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { useMisCasos, useMisPedidos } from '@tuki/core/src/backend/consultas';
import { useRevision, textoMejoras, type Ancho, type Nota } from './RevisionProvider';

const ANCHO_PANEL = 340;
const UMBRAL_ANCHA = 1000;
const ANCHOS: Ancho[] = [360, 390, 412, 'disponible'];

const activa = Platform.OS === 'web' && (__DEV__ || process.env.EXPO_PUBLIC_REVISION === '1');

export function MarcoRevision({ children }: { children: React.ReactNode }) {
  if (!activa) return <>{children}</>;
  return <MarcoWeb>{children}</MarcoWeb>;
}

function MarcoWeb({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const { c } = useTema();
  const { ancho, abierto, setAbierto } = useRevision();
  const ancha = width >= UMBRAL_ANCHA;
  const panel = ancha ? (abierto ? ANCHO_PANEL : 0) : 0;
  const disponible = Math.max(300, width - panel - (ancha ? 48 : 0));
  const telefono = ancho === 'disponible' ? disponible : Math.min(ancho, disponible);
  const enMarco = ancha && ancho !== 'disponible';

  return (
    <View style={[s.raiz, { height, flexDirection: ancha ? 'row' : 'column', backgroundColor: c.superficieHundida }]}>
      <View style={[s.centro, enMarco && { paddingVertical: espacio[4] }]}>
        <View
          testID="telefono-revision"
          style={[
            { width: telefono, height: enMarco ? height - 32 : height, backgroundColor: c.fondo, overflow: 'hidden' },
            enMarco && { borderRadius: 28, borderWidth: 1, borderColor: c.lineaFuerte },
          ]}
        >
          {children}
        </View>
      </View>
      {ancha && abierto ? (
        <View style={[s.lateral, { width: ANCHO_PANEL, borderLeftColor: c.linea, backgroundColor: c.superficie }]}>
          <Panel />
        </View>
      ) : null}
      {!ancha && abierto ? (
        <View style={[s.velo, { backgroundColor: c.velo }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setAbierto(false)} accessibilityLabel="Cerrar Revisión" />
          <View style={[s.hoja, { maxHeight: height * 0.85, backgroundColor: c.superficie }]}>
            <Panel />
          </View>
        </View>
      ) : null}
      {!abierto ? (
        <Pressable
          onPress={() => setAbierto(true)}
          accessibilityRole="button"
          accessibilityLabel="Abrir Revisión"
          style={[s.flotante, { backgroundColor: c.texto }]}
        >
          <Icon name="nota" size={18} color={c.fondo} />
          <Texto variante="etiqueta" style={{ color: c.fondo }}>
            Revisión
          </Texto>
        </Pressable>
      ) : null}
    </View>
  );
}

type Seccion = 'pantallas' | 'notas';

function Panel() {
  const { c, oscuro } = useTema();
  const { ancho, setAncho, setAbierto, notas, agregarNota, alternarNota } = useRevision();
  const pathname = usePathname();
  const router = useRouter();
  const { data: pedidos } = useMisPedidos();
  const { data: casos } = useMisCasos();
  const [seccion, setSeccion] = useState<Seccion>('notas');
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<'pendiente' | 'resuelta' | 'todas'>('pendiente');
  const [copiado, setCopiado] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);

  const ir = (ruta: string) => router.navigate(ruta as Href);
  const pendientes = notas.filter((n) => n.estado === 'pendiente').length;
  const visibles = notas.filter((n) => filtro === 'todas' || n.estado === filtro);

  const pantallas = [
    { t: 'Inicio', p: '/' },
    { t: '¿Qué pedimos?', p: '/cena' },
    { t: 'Tu pedido (carrito)', p: '/carrito' },
    { t: 'Pizzería Demo Roca', p: '/local/loc-roca' },
    { t: 'Librería Demo Roca', p: '/local/loc-libreria-roca' },
    { t: 'Actividad', p: '/actividad' },
    { t: 'Ayuda', p: '/ayuda' },
    ...(pedidos ?? []).slice(0, 5).map((p) => ({ t: `Pedido ${p.id}`, p: `/pedido/${p.id}` })),
    ...(casos ?? []).slice(0, 5).map((x) => ({ t: `Reclamo ${x.id}`, p: `/caso/${x.id}` })),
  ];

  const copiar = async () => {
    const t = textoMejoras(notas);
    try {
      if (await Clipboard.setStringAsync(t)) {
        setManual(null);
        setCopiado(`Copiadas ${pendientes} mejoras pendientes`);
        return;
      }
      throw new Error('sin permiso');
    } catch {
      setCopiado(null);
      setManual(t);
    }
  };

  const abrirContexto = (n: Nota) => {
    setAncho(n.ancho);
    ir(n.pantalla);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={s.cabecera}>
        <View style={{ flex: 1 }}>
          <Texto variante="enfasis">Revisión</Texto>
          <Texto variante="nota" tono="terciario">
            Solo en desarrollo · tema {oscuro ? 'oscuro' : 'claro'}
          </Texto>
        </View>
        <Pressable onPress={() => setAbierto(false)} accessibilityRole="button" accessibilityLabel="Cerrar Revisión" style={[s.cerrar, { borderColor: c.linea }]}>
          <Icon name="cerrar" size={20} />
        </Pressable>
      </View>

      <View style={s.bloque}>
        <Texto variante="micro" tono="terciario">
          ANCHO
        </Texto>
        <GrupoChips etiqueta="Ancho del teléfono">
          {ANCHOS.map((a) => (
            <Chip key={String(a)} texto={a === 'disponible' ? 'Completo' : `${a}`} seleccionado={ancho === a} onPress={() => setAncho(a)} />
          ))}
        </GrupoChips>
        <GrupoChips etiqueta="Sección">
          <Chip texto={`Notas (${pendientes})`} seleccionado={seccion === 'notas'} onPress={() => setSeccion('notas')} />
          <Chip texto="Pantallas" seleccionado={seccion === 'pantallas'} onPress={() => setSeccion('pantallas')} />
        </GrupoChips>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.cuerpo} keyboardShouldPersistTaps="handled">
        {seccion === 'pantallas' ? (
          <View style={{ gap: espacio[1] }}>
            {pantallas.map((x) => (
              <Pressable
                key={x.p}
                onPress={() => ir(x.p)}
                accessibilityRole="link"
                accessibilityLabel={`Ir a ${x.t}`}
                style={({ pressed }) => [
                  s.fila,
                  { borderColor: pathname === x.p ? c.sobreMarcaSuave : c.linea, backgroundColor: pathname === x.p ? c.marcaSuave : 'transparent' },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Texto variante="cuerpo">{x.t}</Texto>
                  <Texto variante="nota" tono="terciario">
                    {x.p}
                  </Texto>
                </View>
                <Icon name="flecha" size={18} color={c.texto3} />
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={{ gap: espacio[3] }}>
            <View style={[s.nota, { borderColor: c.lineaFuerte }]}>
              <TextInput
                value={texto}
                onChangeText={setTexto}
                placeholder="¿Qué cambiarías de esta pantalla?"
                placeholderTextColor={c.texto3}
                multiline
                accessibilityLabel="Texto de la mejora"
                style={[s.entrada, { color: c.texto }]}
              />
            </View>
            <Texto variante="nota" tono="terciario">
              Se guarda con {pathname} · {ancho === 'disponible' ? 'ancho completo' : `${ancho} px`}
            </Texto>
            <Boton
              texto="Anotar mejora"
              icono="nota"
              ancho
              deshabilitado={!texto.trim()}
              onPress={() => {
                agregarNota(texto, { pantalla: pathname, escenario: 'Datos reales', rol: 'vecino', ancho });
                setTexto('');
              }}
            />
            <GrupoChips etiqueta="Filtrar notas">
              {(['pendiente', 'resuelta', 'todas'] as const).map((f) => (
                <Chip key={f} texto={f === 'pendiente' ? 'Pendientes' : f === 'resuelta' ? 'Resueltas' : 'Todas'} seleccionado={filtro === f} onPress={() => setFiltro(f)} />
              ))}
            </GrupoChips>
            {visibles.length === 0 ? (
              <Texto variante="nota" tono="terciario">
                No hay notas en este filtro.
              </Texto>
            ) : null}
            {visibles.map((n) => (
              <View key={n.id} style={[s.notaItem, { borderColor: c.linea }]}>
                <View style={{ flexDirection: 'row', gap: espacio[2], alignItems: 'center' }}>
                  <Insignia texto={n.estado === 'pendiente' ? 'Pendiente' : 'Resuelta'} tono={n.estado === 'pendiente' ? 'alerta' : 'ok'} />
                  <Texto variante="nota" tono="terciario">
                    {n.pantalla} · {n.ancho === 'disponible' ? 'completo' : `${n.ancho} px`}
                  </Texto>
                </View>
                <Texto variante="cuerpo">{n.texto}</Texto>
                <View style={{ flexDirection: 'row', gap: espacio[2], flexWrap: 'wrap' }}>
                  <Boton texto={n.estado === 'pendiente' ? 'Marcar resuelta' : 'Reabrir'} variante="secundario" icono="check" onPress={() => alternarNota(n.id)} />
                  <Boton texto="Abrir contexto" variante="fantasma" iconoFinal="flecha" onPress={() => abrirContexto(n)} />
                </View>
              </View>
            ))}
            <Boton texto={copiado ?? 'Copiar mejoras pendientes'} icono="copiar" variante="secundario" ancho onPress={copiar} />
            {manual !== null ? (
              <View style={{ gap: espacio[2] }}>
                <Aviso tono="alerta" texto="El navegador no dejó copiar. Seleccioná el texto y copialo a mano." />
                <TextInput value={manual} multiline editable={false} selectTextOnFocus accessibilityLabel="Mejoras pendientes" style={[s.entrada, { color: c.texto }]} />
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  raiz: { width: '100%' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', minWidth: 0 },
  lateral: { borderLeftWidth: 1 },
  velo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'flex-end' },
  hoja: { borderTopLeftRadius: radio.lg, borderTopRightRadius: radio.lg, overflow: 'hidden' },
  flotante: {
    position: 'absolute',
    right: espacio[4],
    bottom: 88,
    minHeight: 40,
    paddingHorizontal: espacio[4],
    borderRadius: radio.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio[2],
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: espacio[2], padding: espacio[4], paddingBottom: espacio[2] },
  cerrar: { width: TOQUE_MIN, height: TOQUE_MIN, borderRadius: radio.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bloque: { paddingHorizontal: espacio[4], gap: espacio[3], paddingBottom: espacio[3] },
  cuerpo: { padding: espacio[4], paddingBottom: espacio[10] },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio[2], minHeight: TOQUE_MIN, paddingHorizontal: espacio[3], paddingVertical: espacio[2], borderRadius: radio.md, borderWidth: 1 },
  nota: { borderWidth: 1, borderRadius: radio.md, padding: espacio[2] },
  entrada: { minHeight: 72, fontSize: 15, textAlignVertical: 'top', padding: espacio[1] },
  notaItem: { borderWidth: 1, borderRadius: radio.md, padding: espacio[3], gap: espacio[2] },
});

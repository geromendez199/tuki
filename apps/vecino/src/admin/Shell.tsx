// Estructura de la consola: barra superior con marca y cuenta, menú lateral agrupado (escritorio) y pestañas (celular).
// Cada ítem es un enlace real a su ruta; el menú solo muestra lo que el rol puede ver (el servidor valida igual).
import { Link } from 'expo-router';
import { Pressable, ScrollView, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { Icon } from '@tuki/core/src/ui/Icon';
import { Texto } from '@tuki/core/src/ui/Texto';
import { TukiLogo } from '@tuki/core/src/ui/TukiMark';
import { useTema } from '@tuki/core/src/ui/tema';
import { espacio, radio, TOQUE_MIN } from '@tuki/core/src/ui/tokens';
import { ETIQUETA_ROL, type PermisosAdmin } from '@tuki/core/src/domain/admin';
import { gruposVisibles, type ContadorId, type Modulo, type ModuloId } from './modulos';

export type Contadores = Partial<Record<ContadorId, number>>;

function Contador({ n }: { n: number | undefined }) {
  const { c } = useTema();
  if (!n) return null;
  return (
    <View accessibilityLabel={`${n} pendientes`} style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: radio.pill, backgroundColor: c.alerta, alignItems: 'center', justifyContent: 'center' }}>
      <Texto variante="nota" style={{ fontWeight: '700', color: '#1B1B1B' }}>{n > 99 ? '99+' : n}</Texto>
    </View>
  );
}

function Pronto() {
  return <Texto variante="micro" tono="terciario">Pronto</Texto>;
}

/** Barra superior: marca a la izquierda, cuenta y salida a la derecha. */
export function BarraAdmin({ cuenta, rol, onSalir }: { cuenta: string; rol: string; onSalir: () => void }) {
  const { c } = useTema();
  const { width } = useWindowDimensions();
  const ancho = width >= 700;
  return (
    <View accessibilityRole="header" style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: 64, paddingHorizontal: espacio[4], borderBottomWidth: 1, borderColor: c.linea, backgroundColor: c.superficie }}>
      <TukiLogo size={28} />
      <View style={{ paddingHorizontal: espacio[3], paddingVertical: 4, borderRadius: radio.pill, backgroundColor: c.marcaSuave }}>
        <Texto variante="etiqueta" tono="marca">Administración</Texto>
      </View>
      <View style={{ flex: 1 }} />
      {ancho ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Texto variante="etiqueta" numberOfLines={1}>{cuenta}</Texto>
          <Texto variante="nota" tono="secundario">{rol}</Texto>
        </View>
      ) : null}
      <Pressable onPress={onSalir} accessibilityRole="button" accessibilityLabel="Salir del panel y volver a la app" style={{ minHeight: TOQUE_MIN, paddingHorizontal: espacio[3], borderRadius: radio.md, borderWidth: 1, borderColor: c.linea, justifyContent: 'center' }}>
        <Texto variante="etiqueta">Salir</Texto>
      </Pressable>
    </View>
  );
}

export function rolLegible(p: PermisosAdmin | null | undefined) {
  return p ? ETIQUETA_ROL[p.rol] : 'Equipo Tuki';
}

interface MenuProps { actual: ModuloId | undefined; permisos: PermisosAdmin | null | undefined; contadores: Contadores }

export function MenuLateral({ actual, permisos, contadores }: MenuProps) {
  const { c } = useTema();
  return (
    <View accessibilityRole="menu" style={{ width: 248, gap: espacio[5], paddingVertical: espacio[4], paddingRight: espacio[3], borderRightWidth: 1, borderColor: c.linea }}>
      {gruposVisibles(permisos).map((g) => (
        <View key={g.titulo} style={{ gap: espacio[1] }}>
          <Texto variante="nota" tono="terciario" style={{ paddingHorizontal: espacio[3], letterSpacing: 0.6, textTransform: 'uppercase' }}>{g.titulo}</Texto>
          {g.modulos.map((m) => <ItemLateral key={m.id} m={m} sel={actual === m.id} n={m.contador ? contadores[m.contador] : undefined} />)}
        </View>
      ))}
    </View>
  );
}

function ItemLateral({ m, sel, n }: { m: Modulo; sel: boolean; n: number | undefined }) {
  const { c } = useTema();
  const estilo: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: TOQUE_MIN, paddingHorizontal: espacio[3], borderRadius: radio.md, backgroundColor: sel ? c.marcaSuave : 'transparent' };
  return (
    <Link href={m.ruta as never} asChild>
      <Pressable accessibilityRole="link" accessibilityState={{ selected: sel }} accessibilityLabel={m.listo ? m.texto : `${m.texto}, todavía no disponible`} style={estilo}>
        <Icon name={m.icono} size={20} color={sel ? c.marca : c.texto2} />
        <Texto variante="etiqueta" tono={sel ? 'marca' : 'principal'} style={{ flex: 1 }}>{m.texto}</Texto>
        {m.listo ? <Contador n={n} /> : <Pronto />}
      </Pressable>
    </Link>
  );
}

export function NavAdmin({ actual, permisos, contadores }: MenuProps) {
  const { c } = useTema();
  const todos = gruposVisibles(permisos).flatMap((g) => g.modulos);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Secciones del panel" contentContainerStyle={{ gap: espacio[2], paddingRight: espacio[4] }}>
      {todos.map((m) => {
        const sel = actual === m.id;
        return (
          <Link key={m.id} href={m.ruta as never} asChild>
            <Pressable accessibilityRole="link" accessibilityState={{ selected: sel }} accessibilityLabel={m.listo ? m.texto : `${m.texto}, todavía no disponible`} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio[2], minHeight: TOQUE_MIN, paddingHorizontal: espacio[4], borderRadius: radio.pill, borderWidth: 1, borderColor: sel ? c.marca : c.linea, backgroundColor: sel ? c.marcaSuave : c.superficie }}>
              <Texto variante="etiqueta" tono={sel ? 'marca' : 'principal'}>{m.texto}</Texto>
              {m.listo ? <Contador n={m.contador ? contadores[m.contador] : undefined} /> : null}
            </Pressable>
          </Link>
        );
      })}
    </ScrollView>
  );
}

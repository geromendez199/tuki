import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { color, font, radius, space, TOQUE_MIN } from './theme';
import { formatPesos } from '../domain/money';

export function Pantalla({
  children,
  bordes = ['top'],
  fondo = color.bg,
}: {
  children: React.ReactNode;
  bordes?: ('top' | 'bottom')[];
  fondo?: string;
}) {
  return (
    <SafeAreaView edges={bordes} style={{ flex: 1, backgroundColor: fondo }}>
      {children}
    </SafeAreaView>
  );
}

export function Encabezado({
  titulo,
  subtitulo,
  onVolver,
  derecha,
}: {
  titulo: string;
  subtitulo?: string;
  onVolver?: () => void;
  derecha?: React.ReactNode;
}) {
  return (
    <View style={s.encabezado}>
      {onVolver ? (
        <Pressable onPress={onVolver} accessibilityRole="button" accessibilityLabel="Volver" style={s.toque}>
          <Icon name="volver" />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={font.h2} accessibilityRole="header" numberOfLines={2}>{titulo}</Text>
        {subtitulo ? <Text style={font.chico}>{subtitulo}</Text> : null}
      </View>
      {derecha}
    </View>
  );
}

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro';

export function Boton({
  texto,
  onPress,
  variante = 'primario',
  icono,
  deshabilitado,
  ayuda,
  ancho,
}: {
  texto: string;
  onPress: () => void;
  variante?: Variante;
  icono?: React.ComponentProps<typeof Icon>['name'];
  deshabilitado?: boolean;
  ayuda?: string;
  ancho?: boolean;
}) {
  const fondo =
    variante === 'primario' ? color.brand : variante === 'peligro' ? color.dangerBg : variante === 'secundario' ? color.card : 'transparent';
  const letra =
    variante === 'primario' ? '#FFFFFF' : variante === 'peligro' ? color.danger : color.brand;
  const borde = variante === 'secundario' ? color.line : variante === 'peligro' ? color.danger : 'transparent';
  const f = useFoco();
  return (
    <Pressable
      onPress={onPress}
      disabled={deshabilitado}
      accessibilityRole="button"
      accessibilityLabel={texto}
      accessibilityHint={ayuda}
      accessibilityState={{ disabled: !!deshabilitado }}
      {...f.props}
      style={({ pressed }) => [
        s.boton,
        { backgroundColor: fondo, borderColor: borde, opacity: deshabilitado ? 0.45 : pressed ? 0.85 : 1 },
        ancho && { alignSelf: 'stretch' },
        f.enFoco && s.foco,
      ]}
    >
      {icono ? <Icon name={icono} color={letra} size={20} /> : null}
      <Text style={[s.botonTexto, { color: letra }]}>{texto}</Text>
    </Pressable>
  );
}

// Anillo de foco visible para teclado en Chrome (onFocus/onBlur de Pressable).
function useFoco() {
  const [enFoco, setEnFoco] = React.useState(false);
  return {
    enFoco,
    props: { onFocus: () => setEnFoco(true), onBlur: () => setEnFoco(false) },
  };
}

function TarjetaPulsable({
  children,
  onPress,
  etiqueta,
  base,
  estilo,
}: {
  children: React.ReactNode;
  onPress: () => void;
  etiqueta?: string;
  base: ViewStyle;
  estilo?: ViewStyle;
}) {
  const f = useFoco();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      {...f.props}
      style={({ pressed }) => [s.tarjeta, base, estilo, pressed && { opacity: 0.9 }, f.enFoco && s.foco]}
    >
      {children}
    </Pressable>
  );
}

export function Tarjeta({
  children,
  tono,
  estilo,
  onPress,
  etiqueta,
}: {
  children: React.ReactNode;
  tono?: 'normal' | 'atenuada' | 'alerta';
  estilo?: ViewStyle;
  onPress?: () => void;
  etiqueta?: string;
}) {
  const base: ViewStyle = {
    backgroundColor: tono === 'alerta' ? color.warnBg : tono === 'atenuada' ? color.neutral : color.card,
    borderColor: tono === 'alerta' ? '#F2C48D' : color.line,
  };
  if (onPress) {
    return <TarjetaPulsable onPress={onPress} etiqueta={etiqueta} base={base} estilo={estilo}>{children}</TarjetaPulsable>;
  }
  return <View style={[s.tarjeta, base, estilo]}>{children}</View>;
}

export function Insignia({
  texto,
  tono = 'neutro',
}: {
  texto: string;
  tono?: 'ok' | 'alerta' | 'peligro' | 'neutro' | 'marca';
}) {
  const map = {
    ok: { bg: color.okBg, fg: color.ok },
    alerta: { bg: color.warnBg, fg: color.warn },
    peligro: { bg: color.dangerBg, fg: color.danger },
    neutro: { bg: color.neutral, fg: color.muted },
    marca: { bg: color.brandSoft, fg: color.brand },
  }[tono];
  return (
    <View style={[s.insignia, { backgroundColor: map.bg }]}>
      <Text style={[font.micro, { color: map.fg }]}>{texto}</Text>
    </View>
  );
}

export function Chip({
  texto,
  seleccionado,
  onPress,
}: {
  texto: string;
  seleccionado: boolean;
  onPress: () => void;
}) {
  const f = useFoco();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: seleccionado }}
      accessibilityLabel={texto}
      {...f.props}
      style={[
        s.chip,
        seleccionado ? { backgroundColor: color.brand, borderColor: color.brand } : { backgroundColor: color.card, borderColor: color.line },
        f.enFoco && s.foco,
      ]}
    >
      <Text style={{ color: seleccionado ? '#FFFFFF' : color.ink, fontWeight: '700', fontSize: 15 }}>{texto}</Text>
    </Pressable>
  );
}

export function Contador({
  etiqueta,
  valor,
  onChange,
  min = 0,
  max = 99,
  paso = 1,
  formato,
}: {
  etiqueta: string;
  valor: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  paso?: number;
  formato?: (n: number) => string;
}) {
  const texto = formato ? formato(valor) : String(valor);
  return (
    <View style={s.contador} accessibilityLabel={`${etiqueta}: ${texto}`}>
      <Pressable
        onPress={() => onChange(Math.max(min, valor - paso))}
        disabled={valor <= min}
        accessibilityRole="button"
        accessibilityLabel={`Bajar ${etiqueta}`}
        style={[s.contadorBoton, valor <= min && { opacity: 0.4 }]}
      >
        <Icon name="menos" />
      </Pressable>
      <Text style={[font.h3, { minWidth: 84, textAlign: 'center' }]}>{texto}</Text>
      <Pressable
        onPress={() => onChange(Math.min(max, valor + paso))}
        disabled={valor >= max}
        accessibilityRole="button"
        accessibilityLabel={`Subir ${etiqueta}`}
        style={[s.contadorBoton, valor >= max && { opacity: 0.4 }]}
      >
        <Icon name="mas" />
      </Pressable>
    </View>
  );
}

export function Campo({
  etiqueta,
  valor,
  onChangeText,
  placeholder,
  multilinea,
  buscar,
}: {
  etiqueta: string;
  valor: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  multilinea?: boolean;
  buscar?: boolean;
}) {
  return (
    <View style={{ gap: space.xs }}>
      <Text style={font.micro}>{etiqueta}</Text>
      <View style={[s.campo, buscar && { borderRadius: radius.pill }]}>
        {buscar ? <Icon name="buscar" color={color.muted} /> : null}
        <TextInput
          value={valor}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#7A8A84"
          multiline={multilinea}
          accessibilityLabel={etiqueta}
          returnKeyType="search"
          style={[s.campoTexto, multilinea && { minHeight: 80, textAlignVertical: 'top' }]}
        />
      </View>
    </View>
  );
}

export function Vacio({ titulo, texto, accion }: { titulo: string; texto: string; accion?: React.ReactNode }) {
  return (
    <Tarjeta tono="atenuada" estilo={{ alignItems: 'flex-start', gap: space.sm }}>
      <Text style={font.h3}>{titulo}</Text>
      <Text style={font.chico}>{texto}</Text>
      {accion}
    </Tarjeta>
  );
}

export function Precio({ valor, grande }: { valor: number; grande?: boolean }) {
  return (
    <Text style={{ fontSize: grande ? 28 : 17, fontWeight: '800', color: color.ink }} accessibilityLabel={formatPesos(valor)}>
      {formatPesos(valor)}
    </Text>
  );
}

export function Cargando() {
  return (
    <View style={{ padding: space.xl, alignItems: 'center' }}>
      <ActivityIndicator color={color.brand} />
    </View>
  );
}

export function Fila({ izquierda, derecha, negrita }: { izquierda: string; derecha: string; negrita?: boolean }) {
  return (
    <View style={s.fila}>
      <Text style={[font.chico, { flex: 1, color: negrita ? color.ink : color.muted }, negrita && font.h3]}>{izquierda}</Text>
      <Text style={[font.chico, { color: negrita ? color.ink : color.ink, fontWeight: negrita ? '800' : '600' }, negrita && { fontSize: 17 }]}>
        {derecha}
      </Text>
    </View>
  );
}

export function Aviso({ texto, tono = 'neutro' }: { texto: string; tono?: 'neutro' | 'alerta' | 'ok' }) {
  const map = {
    neutro: { bg: color.brandSoft, fg: color.brand },
    alerta: { bg: color.warnBg, fg: color.warn },
    ok: { bg: color.okBg, fg: color.ok },
  }[tono];
  return (
    <View style={[s.aviso, { backgroundColor: map.bg }]} accessibilityRole="alert">
      <Text style={{ color: map.fg, fontSize: 15, lineHeight: 21, fontWeight: '600' }}>{texto}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  toque: {
    width: TOQUE_MIN,
    height: TOQUE_MIN,
    borderRadius: TOQUE_MIN / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
  },
  boton: {
    minHeight: TOQUE_MIN,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  botonTexto: { fontSize: 16, fontWeight: '800' },
  foco: { outlineWidth: 3, outlineColor: color.focus, outlineStyle: 'solid' } as ViewStyle,
  tarjeta: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },
  insignia: { alignSelf: 'flex-start', paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.pill },
  chip: {
    minHeight: TOQUE_MIN,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    alignSelf: 'flex-start',
  },
  contadorBoton: {
    width: TOQUE_MIN,
    height: TOQUE_MIN,
    borderRadius: TOQUE_MIN / 2,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: TOQUE_MIN,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.card,
  },
  campoTexto: { flex: 1, fontSize: 16, color: color.ink, paddingVertical: space.sm },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 2 },
  aviso: { padding: space.md, borderRadius: radius.md },
});

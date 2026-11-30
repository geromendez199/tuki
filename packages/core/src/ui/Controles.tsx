import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type KeyboardTypeOptions, type ViewStyle, type TextInputProps } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { tactil } from './tactil';
import { espacio, FAMILIA, radio, tipografia, TOQUE_MIN } from './tokens';

const anilloFoco = (color: string) =>
  ({ outlineColor: color, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' }) as ViewStyle;

// ---------------------------------------------------------------- Chip
export function Chip({
  texto,
  seleccionado,
  onPress,
  icono,
  multiple,
  accion,
  conmutador,
}: {
  texto: string;
  seleccionado: boolean;
  onPress: () => void;
  icono?: IconName;
  multiple?: boolean;
  accion?: boolean; // chip que ejecuta algo (sugerencia), no una opción seleccionable
  conmutador?: boolean;
}) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <Pressable
      onPress={() => {
        tactil.seleccion();
        onPress();
      }}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      accessibilityRole={accion || conmutador ? 'button' : multiple ? 'checkbox' : 'radio'}
      aria-pressed={conmutador ? seleccionado : undefined}
      accessibilityState={accion || conmutador ? undefined : { checked: seleccionado }}
      aria-checked={accion || conmutador ? undefined : seleccionado}
      accessibilityLabel={texto}
      style={({ pressed }) => [
        s.chip,
        seleccionado
          ? { backgroundColor: c.marcaSuave, borderColor: c.sobreMarcaSuave }
          : { backgroundColor: c.superficie, borderColor: c.linea },
        pressed && { opacity: 0.85 },
        foco && anilloFoco(c.foco),
      ]}
    >
      {seleccionado ? <Icon name="check" size={16} color={c.sobreMarcaSuave} /> : icono ? <Icon name={icono} size={16} color={c.texto2} /> : null}
      <Texto variante="etiqueta" tono={seleccionado ? 'marca' : 'principal'}>
        {texto}
      </Texto>
    </Pressable>
  );
}

export function GrupoChips({ children, etiqueta, acciones }: { children: React.ReactNode; etiqueta?: string; acciones?: boolean }) {
  return (
    <View accessibilityRole={acciones ? undefined : 'radiogroup'} accessibilityLabel={etiqueta} style={s.grupo}>
      {children}
    </View>
  );
}

// ---------------------------------------------------------------- Segmentado
export function Segmentado<T extends string>({
  opciones,
  valor,
  onCambio,
  etiqueta,
  etiquetaVisible,
}: {
  opciones: { valor: T; texto: string; icono?: IconName }[];
  valor: T;
  onCambio: (v: T) => void;
  etiqueta: string;
  /** Muestra la etiqueta arriba. Obligatorio cuando las opciones solas no se entienden (p. ej. Sí / No). */
  etiquetaVisible?: boolean;
}) {
  const { c } = useTema();
  const control = (
    <View accessibilityRole="radiogroup" accessibilityLabel={etiqueta} style={[s.segmentado, { backgroundColor: c.superficieHundida, borderColor: c.linea }]}>
      {opciones.map((o) => {
        const sel = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => {
              if (!sel) tactil.seleccion();
              onCambio(o.valor);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: sel }}
            aria-checked={sel}
            accessibilityLabel={o.texto}
            style={({ pressed }) => [
              s.segmento,
              sel && { backgroundColor: c.superficie, borderColor: c.lineaFuerte },
              pressed && !sel && { opacity: 0.8 },
            ]}
          >
            {o.icono ? <Icon name={o.icono} size={18} color={sel ? c.texto : c.texto2} /> : null}
            <Texto variante="etiqueta" tono={sel ? 'principal' : 'secundario'}>
              {o.texto}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
  if (!etiquetaVisible) return control;
  return (
    <View style={{ gap: espacio[2] }}>
      <Texto variante="etiqueta">{etiqueta}</Texto>
      {control}
    </View>
  );
}

// ---------------------------------------------------------------- Casilla
/** Opción de sí o no con su texto al lado: se marca o desmarca con un toque. */
export function Casilla({ texto, detalle, valor, onCambio }: { texto: string; detalle?: string; valor: boolean; onCambio: (v: boolean) => void }) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: valor }}
      aria-checked={valor}
      accessibilityLabel={detalle ? `${texto}. ${detalle}` : texto}
      onPress={() => {
        tactil.seleccion();
        onCambio(!valor);
      }}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      style={({ pressed }) => [s.casilla, foco && anilloFoco(c.foco), pressed && { opacity: 0.8 }]}
    >
      <View style={[s.caja, { borderColor: valor ? c.marca : c.lineaFuerte, backgroundColor: valor ? c.marca : c.superficie }]}>
        {valor ? <Icon name="check" size={16} color={c.sobreMarca} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="cuerpo">{texto}</Texto>
        {detalle ? <Texto variante="nota" tono="secundario">{detalle}</Texto> : null}
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------- Contador
export function Contador({
  etiqueta,
  valor,
  onCambio,
  min = 0,
  max = 99,
  paso = 1,
  formato,
}: {
  etiqueta: string;
  valor: number;
  onCambio: (n: number) => void;
  min?: number;
  max?: number;
  paso?: number;
  formato?: (n: number) => string;
}) {
  const { c } = useTema();
  const texto = formato ? formato(valor) : String(valor);
  const cambiar = (n: number) => {
    const v = Math.min(max, Math.max(min, n));
    if (v !== valor) {
      tactil.seleccion();
      onCambio(v);
    }
  };
  const boton = (dir: 1 | -1) => {
    const off = dir < 0 ? valor <= min : valor >= max;
    return (
      <Pressable
        onPress={() => cambiar(valor + dir * paso)}
        disabled={off}
        accessibilityRole="button"
        accessibilityLabel={`${dir < 0 ? 'Restar' : 'Sumar'} ${etiqueta}`}
        hitSlop={4}
        style={({ pressed }) => [
          s.paso,
          { borderColor: c.lineaFuerte, backgroundColor: c.superficie },
          off && { opacity: 0.35 },
          pressed && !off && { backgroundColor: c.superficieHundida },
        ]}
      >
        <Icon name={dir < 0 ? 'menos' : 'mas'} size={20} color={c.texto} />
      </Pressable>
    );
  };
  return (
    <View
      style={s.contador}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={etiqueta}
      accessibilityValue={{ min, max, now: valor, text: texto }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => cambiar(valor + (e.nativeEvent.actionName === 'increment' ? paso : -paso))}
    >
      {boton(-1)}
      <Texto variante="enfasis" tabular centrado style={s.valorContador}>
        {texto}
      </Texto>
      {boton(1)}
    </View>
  );
}

// ---------------------------------------------------------------- Campo de texto
interface CampoProps {
  etiqueta: string;
  valor: string;
  onCambio: (t: string) => void;
  placeholder?: string;
  error?: string | null;
  ayuda?: string;
  multilinea?: boolean;
  teclado?: KeyboardTypeOptions;
  icono?: IconName;
  maxLength?: number;
  autoComplete?: TextInputProps['autoComplete'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  onEnviar?: () => void;
  testID?: string;
  /** Contraseña: oculta lo que se escribe. */
  secreto?: boolean;
}

export function Campo({
  etiqueta,
  valor,
  onCambio,
  placeholder,
  error,
  ayuda,
  multilinea,
  teclado,
  icono,
  maxLength,
  autoComplete,
  autoCapitalize,
  onEnviar,
  testID,
  secreto,
}: CampoProps) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  return (
    <View style={{ gap: espacio[2] }}>
      <Texto variante="etiqueta">{etiqueta}</Texto>
      <View
        style={[
          s.campo,
          { backgroundColor: c.superficie, borderColor: error ? c.error : foco ? c.sobreMarcaSuave : c.lineaFuerte },
          foco && { borderWidth: 2, paddingHorizontal: espacio[3] - 1 },
          multilinea && { alignItems: 'flex-start', paddingVertical: espacio[2] },
        ]}
      >
        {icono ? <Icon name={icono} size={20} color={c.texto3} /> : null}
        <TextInput
          testID={testID}
          value={valor}
          onChangeText={onCambio}
          placeholder={placeholder}
          placeholderTextColor={c.texto3}
          multiline={multilinea}
          keyboardType={teclado}
          secureTextEntry={secreto}
          maxLength={maxLength}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFoco(true)}
          onBlur={() => setFoco(false)}
          onSubmitEditing={onEnviar}
          returnKeyType={onEnviar ? 'done' : undefined}
          accessibilityLabel={etiqueta}
          accessibilityHint={error ?? ayuda}
          maxFontSizeMultiplier={2}
          style={[
            s.entrada,
            { color: c.texto, fontFamily: FAMILIA },
            tipografia.cuerpo,
            multilinea && { minHeight: 88, textAlignVertical: 'top' },
            { outlineStyle: 'none' } as never,
          ]}
        />
      </View>
      {error ? (
        <View style={s.mensajeCampo} accessibilityLiveRegion="polite">
          <Icon name="alerta" size={16} color={c.error} />
          <Texto variante="nota" tono="error" style={{ flex: 1 }}>
            {error}
          </Texto>
        </View>
      ) : ayuda ? (
        <Texto variante="nota" tono="terciario">
          {ayuda}
        </Texto>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  chip: {
    minHeight: TOQUE_MIN,
    paddingHorizontal: espacio[4],
    borderRadius: radio.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio[2],
  },
  grupo: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio[2] },
  casilla: { flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: TOQUE_MIN, paddingVertical: espacio[2], borderRadius: radio.sm },
  caja: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  segmentado: { flexDirection: 'row', padding: 3, borderRadius: radio.md, borderWidth: 1, gap: 3 },
  segmento: {
    flex: 1,
    minHeight: TOQUE_MIN - 4,
    borderRadius: radio.md - 3,
    borderWidth: 1,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio[2],
    paddingHorizontal: espacio[2],
  },
  contador: { flexDirection: 'row', alignItems: 'center', gap: espacio[2] },
  paso: {
    width: TOQUE_MIN,
    height: TOQUE_MIN,
    borderRadius: radio.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valorContador: { minWidth: 88 },
  campo: {
    minHeight: TOQUE_MIN + 4,
    borderRadius: radio.md,
    borderWidth: 1,
    paddingHorizontal: espacio[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio[2],
  },
  entrada: { flex: 1, paddingVertical: espacio[3] },
  mensajeCampo: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio[1] },
});

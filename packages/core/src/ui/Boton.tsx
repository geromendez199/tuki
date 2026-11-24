import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { tactil } from './tactil';
import { espacio, radio, TOQUE_MIN } from './tokens';

export type VarianteBoton = 'primario' | 'secundario' | 'fantasma' | 'peligro';

interface Props {
  texto: string;
  onPress: () => void;
  variante?: VarianteBoton;
  icono?: IconName;
  iconoFinal?: IconName;
  cargando?: boolean;
  deshabilitado?: boolean;
  ancho?: boolean;
  ayuda?: string;
  haptico?: 'toque' | 'ninguno';
  estilo?: ViewStyle;
  testID?: string;
}

export function Boton({
  texto,
  onPress,
  variante = 'primario',
  icono,
  iconoFinal,
  cargando,
  deshabilitado,
  ancho,
  ayuda,
  haptico = 'toque',
  estilo,
  testID,
}: Props) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  const inactivo = deshabilitado || cargando;

  const esquema = {
    primario: { fondo: c.marca, borde: c.marca, texto: c.sobreMarca, tono: 'sobreMarca' as const },
    secundario: { fondo: c.superficie, borde: c.lineaFuerte, texto: c.texto, tono: 'principal' as const },
    fantasma: { fondo: 'transparent', borde: 'transparent', texto: c.sobreMarcaSuave, tono: 'marca' as const },
    peligro: { fondo: c.errorSuave, borde: c.error, texto: c.error, tono: 'error' as const },
  }[variante];

  return (
    <Pressable
      testID={testID}
      onPress={() => {
        if (inactivo) return;
        if (haptico === 'toque') tactil.toque();
        onPress();
      }}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityLabel={texto}
      accessibilityHint={ayuda}
      accessibilityState={{ disabled: !!deshabilitado, busy: !!cargando }}
      style={({ pressed }) => [
        s.base,
        { backgroundColor: esquema.fondo, borderColor: esquema.borde },
        ancho && s.ancho,
        deshabilitado && { opacity: 0.4 },
        pressed && !inactivo && { opacity: 0.86, transform: [{ scale: 0.985 }] },
        foco && { outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' } as ViewStyle,
        estilo,
      ]}
    >
      <View style={s.contenido}>
        {cargando ? (
          <ActivityIndicator color={esquema.texto} size="small" />
        ) : icono ? (
          <Icon name={icono} color={esquema.texto} size={20} />
        ) : null}
        <Texto variante="enfasis" tono={esquema.tono} numberOfLines={2} centrado>
          {texto}
        </Texto>
        {iconoFinal && !cargando ? <Icon name={iconoFinal} color={esquema.texto} size={20} /> : null}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: {
    minHeight: TOQUE_MIN + 4,
    paddingHorizontal: espacio[5],
    paddingVertical: espacio[3],
    borderRadius: radio.md,
    borderWidth: 1,
    justifyContent: 'center',
  },
  ancho: { alignSelf: 'stretch' },
  contenido: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espacio[2] },
});

// Botón de solo ícono (48 × 48). La etiqueta accesible es obligatoria porque no hay texto visible.
export function BotonIcono({
  icono,
  etiqueta,
  onPress,
  variante = 'secundario',
}: {
  icono: IconName;
  etiqueta: string;
  onPress: () => void;
  variante?: 'primario' | 'secundario';
}) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  const primario = variante === 'primario';
  return (
    <Pressable
      onPress={() => {
        tactil.toque();
        onPress();
      }}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      hitSlop={4}
      style={({ pressed }) => [
        {
          width: TOQUE_MIN,
          height: TOQUE_MIN,
          borderRadius: radio.md,
          borderWidth: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primario ? c.marca : c.superficie,
          borderColor: primario ? c.marca : c.lineaFuerte,
        },
        pressed && { opacity: 0.86, transform: [{ scale: 0.97 }] },
        foco && ({ outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' } as ViewStyle),
      ]}
    >
      <Icon name={icono} size={22} color={primario ? c.sobreMarca : c.texto} />
    </Pressable>
  );
}

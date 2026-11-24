import React from 'react';
import { Text, type TextProps, type TextStyle, type StyleProp } from 'react-native';
import { useTema } from './tema';
import { FAMILIA, tipografia, type VarianteTexto } from './tokens';

export type Tono =
  | 'principal'
  | 'secundario'
  | 'terciario'
  | 'marca'
  | 'ok'
  | 'alerta'
  | 'error'
  | 'sobreMarca'
  | 'sobreAcento';

interface Props extends TextProps {
  variante?: VarianteTexto;
  tono?: Tono;
  tabular?: boolean;
  centrado?: boolean;
  style?: StyleProp<TextStyle>;
}

export function Texto({ variante = 'cuerpo', tono = 'principal', tabular, centrado, style, children, ...rest }: Props) {
  const { c } = useTema();
  const color: Record<Tono, string> = {
    principal: c.texto,
    secundario: c.texto2,
    terciario: c.texto3,
    marca: c.sobreMarcaSuave,
    ok: c.ok,
    alerta: c.alerta,
    error: c.error,
    sobreMarca: c.sobreMarca,
    sobreAcento: c.sobreAcento,
  };
  return (
    <Text
      maxFontSizeMultiplier={variante === 'display' || variante === 'titulo' ? 1.5 : 2}
      style={[
        { fontFamily: FAMILIA, color: color[tono] },
        tipografia[variante],
        tabular && { fontVariant: ['tabular-nums'] },
        centrado && { textAlign: 'center' },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

import React from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LOGO_TUKI_RATIO, LOGO_TUKI_XML } from './logoTuki';

// Logo oficial de Tuki (wordmark). `size` es la altura en píxeles; el ancho sigue la proporción del logo.
export function TukiLogo({ size = 36 }: { size?: number }) {
  return (
    <View accessibilityRole="header" accessibilityLabel="Tuki" style={{ height: size, width: size * LOGO_TUKI_RATIO }}>
      <SvgXml xml={LOGO_TUKI_XML} width={size * LOGO_TUKI_RATIO} height={size} />
    </View>
  );
}

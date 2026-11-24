import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { color, font } from './theme';
import { Text, View } from 'react-native';

// Símbolo: cuadrado verde con un fruto mandarina sobre una onda. Se lee bien en máscaras redondas y cuadradas.
export function TukiSimbolo({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect x="0" y="0" width="48" height="48" rx="13" fill={color.brand} />
      <Circle cx="24" cy="19" r="8.5" fill={color.accent} />
      <Path d="M11 34.5c4.2-4 8.4-4 13 0s8.8 4 13 0" stroke={color.accent} strokeWidth="3.2" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function TukiLogo({ size = 40 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="header">
      <TukiSimbolo size={size} />
      <Text style={{ fontSize: size * 0.6, fontWeight: '800', color: color.brand, letterSpacing: -0.5 }}>Tuki</Text>
      <Text style={[font.micro, { marginTop: 2 }]}>Rafaela</Text>
    </View>
  );
}

// Portada generativa de un local sin foto ("Cuadras"). Decorativa: se oculta a lectores de pantalla.
import React, { useMemo, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Rect } from 'react-native-svg';
import { generarCuadras, parametrosPara } from '../arte/cuadras';
import { radio } from './tokens';

export function PortadaLocal({ id, alto = 140, redondeo = radio.lg }: { id: string; alto?: number; redondeo?: number }) {
  const [ancho, setAncho] = useState(0);
  const dibujo = useMemo(() => (ancho > 0 ? generarCuadras(parametrosPara(id, Math.round(ancho), alto)) : null), [id, ancho, alto]);
  const medir = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w !== ancho) setAncho(w);
  };
  return (
    <View
      onLayout={medir}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ height: alto, borderRadius: redondeo, overflow: 'hidden', backgroundColor: '#00214D' }}
    >
      {dibujo ? (
        <Svg width={dibujo.ancho} height={dibujo.alto}>
          <Rect x={0} y={0} width={dibujo.ancho} height={dibujo.alto} fill={dibujo.fondo} />
          <G rotation={dibujo.giro} originX={dibujo.centro.x} originY={dibujo.centro.y}>
            {dibujo.puntos.map((p, i) => (
              <Circle key={`p${i}`} cx={p.x} cy={p.y} r={p.r} fill={p.color} />
            ))}
            {dibujo.rects.map((r, i) => (
              <Rect key={`r${i}`} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.r ?? 0} fill={r.color} />
            ))}
          </G>
        </Svg>
      ) : null}
    </View>
  );
}

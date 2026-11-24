import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { color } from './theme';

// Familia propia: grilla 24×24, trazo redondeado de 1.9 px.
export type IconName =
  | 'inicio' | 'actividad' | 'ayuda' | 'buscar' | 'filtro' | 'comida' | 'tienda'
  | 'servicio' | 'volver' | 'cerrar' | 'mas' | 'menos' | 'check' | 'lugar'
  | 'nota' | 'copiar' | 'reiniciar' | 'reloj' | 'flecha' | 'reclamo';

const TRAZO: Record<IconName, React.ReactNode> = {
  inicio: <Path d="M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5z" />,
  actividad: (
    <>
      <Path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z" />
      <Path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
    </>
  ),
  ayuda: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1.9-1.1 1.7v.4" />
      <Path d="M12 16.8h.01" />
    </>
  ),
  buscar: (
    <>
      <Circle cx="11" cy="11" r="6.5" />
      <Path d="m20 20-4.2-4.2" />
    </>
  ),
  filtro: <Path d="M4 6.5h16M7 12h10M10 17.5h4" />,
  comida: (
    <>
      <Path d="M4.5 5.5c4.2-2.3 10.8-2.3 15 0L12 20.5z" />
      <Path d="M9.5 9.5h.01M13.5 11.5h.01M11 14h.01" />
    </>
  ),
  tienda: (
    <>
      <Path d="M4 9.5 5.5 4.5h13L20 9.5" />
      <Path d="M4 9.5c0 1.4 1.1 2.5 2.5 2.5S9 10.9 9 9.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5" />
      <Path d="M5 12v7.5h14V12M10 19.5v-4h4v4" />
    </>
  ),
  servicio: (
    <>
      <Path d="M14.5 6.5a4.5 4.5 0 0 0 4.9 6.1l-7.5 7.5a2 2 0 0 1-2.8-2.8l7.5-7.5a4.5 4.5 0 0 0-2.1-3.3z" />
      <Path d="M6.5 17.5h.01" />
    </>
  ),
  volver: <Path d="M14.5 5.5 8 12l6.5 6.5" />,
  cerrar: <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  mas: <Path d="M12 5.5v13M5.5 12h13" />,
  menos: <Path d="M5.5 12h13" />,
  check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  lugar: (
    <>
      <Path d="M12 21s-6.5-5.9-6.5-11a6.5 6.5 0 0 1 13 0c0 5.1-6.5 11-6.5 11z" />
      <Circle cx="12" cy="10" r="2.3" />
    </>
  ),
  nota: <Path d="M4.5 19.5h4L19 9l-4-4L4.5 15.5zM13.5 6.5l4 4" />,
  copiar: (
    <>
      <Rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <Path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  reiniciar: (
    <>
      <Path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <Path d="M4.5 4.5v4h4" />
    </>
  ),
  reloj: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  flecha: <Path d="M9.5 6l6 6-6 6" />,
  reclamo: (
    <>
      <Path d="M4.5 12.5 12 4.5l7.5 8-7.5 7z" />
      <Path d="M12 9v4M12 15.8h.01" />
    </>
  ),
};

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color: c = color.ink }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={c}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {TRAZO[name]}
    </Svg>
  );
}

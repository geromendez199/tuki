import { useState } from 'react';
import { urlImagen } from '../domain/imagenes';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import type { Local } from '../domain/types';
import { estaAbierto, proximaApertura } from '../domain/clock';
import { pausaActiva, recibePedidos } from '../domain/horarios';
import { tieneEnvioPropio } from '../domain/direcciones';
import { formatPesos } from '../domain/money';
import { esGastronomia } from '../domain/rubros';
import { Icon } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio, radio } from './tokens';

export function TarjetaComercio({ local, ahora, onPress }: { local: Local; ahora: Date; onPress: () => void }) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  const [hover, setHover] = useState(false);
  const abierto = recibePedidos(local, estaAbierto, ahora);
  const estado = pausaActiva(local.pausadoHasta, ahora) ? 'Pausado un rato' : abierto ? 'Abierto' : `Abre ${proximaApertura(local.horario, ahora) ?? 'pronto'}`;
  const envio = tieneEnvioPropio(local);
  const conProductos = (local.productosTotal ?? local.menu.length) > 0;
  const entrega = envio ? `${local.demora.min}–${local.demora.max} min · Envío propio ${formatPesos(local.envio)}` : conProductos ? 'Solo retiro' : null;
  const gastronomia = esGastronomia(local.rubro);
  const foto = gastronomia ? (local.fotoDestacada ?? local.menu.find((item) => item.disponible && item.imagen)?.imagen ?? null) : null;
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="button"
      accessibilityLabel={[local.nombre, local.rubro, estado, entrega].filter(Boolean).join('. ')}
      style={({ pressed }) => [
        s.tarjeta,
        { borderColor: hover ? c.foco : c.linea, backgroundColor: c.superficie },
        pressed && { opacity: 0.86 },
        foco && { outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' },
      ]}
    >
      <View style={[s.portada, { backgroundColor: c.marcaSuave }]}>
        {foto ? (
          <Image source={{ uri: urlImagen(foto, 360)! }} accessible={false} resizeMode="cover" style={StyleSheet.absoluteFill} />
        ) : local.logo ? (
          <Image source={{ uri: local.logo }} accessible={false} resizeMode="contain" style={s.logo} />
        ) : (
          <Icon name={gastronomia ? 'comida' : 'tienda'} size={36} color={c.sobreMarcaSuave} />
        )}
      </View>
      <View style={s.cuerpo}>
        <View style={s.titulo}>
          <Texto variante="titulo" numberOfLines={2} style={{ flex: 1 }}>{local.nombre}</Texto>
          <Icon name="flecha" size={20} color={c.sobreMarcaSuave} />
        </View>
        <Texto variante="nota" tono="secundario">{local.rubro} · {local.barrio}</Texto>
        <Texto variante="nota" tono={abierto ? 'ok' : 'secundario'}>{estado}</Texto>
        {entrega ? <Texto variante="nota" tono="secundario">{entrega}</Texto> : null}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  tarjeta: { flexGrow: 1, flexBasis: 290, maxWidth: 380, borderRadius: radio.lg, borderWidth: 1, overflow: 'hidden' },
  portada: { height: 142, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { width: 104, height: 90 },
  cuerpo: { padding: espacio[4], gap: espacio[1] },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: espacio[2] },
});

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
  const entrega = envio ? `${local.demora.min}–${local.demora.max} min · Envío propio ${formatPesos(local.envio)}` : null;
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
      <View style={[s.miniatura, { backgroundColor: foto ? c.marcaSuave : '#FFFFFF', borderColor: c.linea }]}>
        {foto ? (
          <Image source={{ uri: urlImagen(foto, 160)! }} accessible={false} resizeMode="cover" style={StyleSheet.absoluteFill} />
        ) : local.logo ? (
          <Image source={{ uri: local.logo }} accessible={false} resizeMode="contain" style={local.logoRedondo ? s.logoRedondo : s.logo} />
        ) : (
          <Icon name={gastronomia ? 'comida' : 'tienda'} size={28} color={c.sobreMarcaSuave} />
        )}
      </View>
      <View style={s.cuerpo}>
        <Texto variante="enfasis" numberOfLines={1}>{local.nombre}</Texto>
        <Texto variante="nota" tono="secundario" numberOfLines={1}>{local.rubro} · {local.barrio}</Texto>
        <Texto variante="nota" tono={abierto ? 'ok' : 'secundario'} numberOfLines={1}>{entrega ? `${estado} · ${entrega}` : estado}</Texto>
      </View>
      <Icon name="flecha" size={20} color={c.texto3} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  tarjeta: {
    flexGrow: 1, flexBasis: 320, flexDirection: 'row', alignItems: 'center', gap: espacio[3],
    padding: espacio[3], borderRadius: radio.lg, borderWidth: 1, minHeight: 96,
  },
  miniatura: { width: 72, height: 72, borderRadius: 12, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 60, height: 52 },
  logoRedondo: { width: 70, height: 70, borderRadius: 35 },
  cuerpo: { flex: 1, gap: 2, minWidth: 0 },
});

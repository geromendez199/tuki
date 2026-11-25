// Fila de comercio para listas del inicio: logo, nombre, datos de entrega y estado escrito (no solo color).
import { useState } from 'react';
import { Image, Pressable, View, type ViewStyle } from 'react-native';
import type { Local } from '../domain/types';
import { estaAbierto, proximaApertura } from '../domain/clock';
import { pausaActiva, recibePedidos } from '../domain/horarios';
import { formatPesos } from '../domain/money';
import { esGastronomia } from '../domain/rubros';
import { Icon } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio, radio, TOQUE_MIN } from './tokens';

export function TarjetaComercio({ local, ahora, onPress }: { local: Local; ahora: Date; onPress: () => void }) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  const abierto = recibePedidos(local, estaAbierto, ahora);
  const estado = pausaActiva(local.pausadoHasta, ahora) ? 'Pausado un rato' : abierto ? 'Abierto' : `Abre ${proximaApertura(local.horario, ahora) ?? 'pronto'}`;
  const entrega = local.barriosEnvio.length ? `Envío ${formatPesos(local.envio)} · ${local.demora.min}–${local.demora.max} min` : 'Solo retiro';
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      accessibilityRole="button"
      accessibilityLabel={`${local.nombre}. ${local.rubro}. ${estado}. ${entrega}`}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', gap: espacio[3], minHeight: TOQUE_MIN + espacio[4], paddingVertical: espacio[3] },
        pressed && { opacity: 0.85 },
        foco && ({ outlineColor: c.foco, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid', borderRadius: radio.md } as ViewStyle),
      ]}
    >
      <View style={{ width: 56, height: 56, borderRadius: radio.md, borderWidth: 1, borderColor: c.linea, backgroundColor: c.superficie, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {local.logo ? (
          <Image source={{ uri: local.logo }} accessible={false} resizeMode="contain" style={{ width: 52, height: 52 }} />
        ) : (
          <Icon name={esGastronomia(local.rubro) ? 'comida' : 'tienda'} size={24} color={c.marca} />
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="enfasis" numberOfLines={2}>{local.nombre}</Texto>
        <Texto variante="nota" tono="secundario" numberOfLines={1}>
          {local.rubro}
          {local.barriosEnvio.length ? ` · Envío ${formatPesos(local.envio)}` : ' · Solo retiro'}
        </Texto>
        <Texto variante="nota" tono="secundario" numberOfLines={1}>
          <Texto variante="nota" tono={abierto ? 'marca' : 'secundario'} style={{ fontWeight: '600' }}>{estado}</Texto>
          {local.barriosEnvio.length ? ` · ${local.demora.min}–${local.demora.max} min` : ''}
        </Texto>
      </View>
      <Icon name="flecha" size={20} color={c.texto3} />
    </Pressable>
  );
}

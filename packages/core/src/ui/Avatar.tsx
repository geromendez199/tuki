// Foto de perfil redonda; sin foto, las iniciales sobre azul marino.
import { Image, View } from 'react-native';
import { iniciales } from '../domain/cuenta';
import { Icon } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';

export function Avatar({ foto, nombre, apellido, tamano = 40 }: { foto?: string | null; nombre?: string | null; apellido?: string | null; tamano?: number }) {
  const { c } = useTema();
  const letras = iniciales(nombre, apellido);
  return (
    <View
      accessible={false}
      style={{ width: tamano, height: tamano, borderRadius: tamano / 2, overflow: 'hidden', backgroundColor: c.marca, alignItems: 'center', justifyContent: 'center' }}
    >
      {foto ? (
        <Image source={{ uri: foto }} resizeMode="cover" style={{ width: tamano, height: tamano }} />
      ) : letras ? (
        <Texto variante={tamano >= 64 ? 'titulo' : 'etiqueta'} tono="sobreMarca" style={tamano >= 64 ? { fontSize: Math.round(tamano * 0.36) } : undefined}>
          {letras}
        </Texto>
      ) : (
        <Icon name="persona" size={Math.round(tamano * 0.5)} color={c.sobreMarca} />
      )}
    </View>
  );
}

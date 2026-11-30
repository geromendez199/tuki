// Elegir la foto de perfil: la galería del teléfono (o un archivo en la computadora), recorte cuadrado al centro,
// 400 px y JPEG comprimido (~40 KB) para no gastar datos. En iOS y Android la galería no pide permiso
// (el sistema muestra su propio selector); la cámara no se usa.
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const LADO = 400;

export async function elegirFotoPerfil(): Promise<Blob | ArrayBuffer | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (r.canceled || !r.assets?.[0]) return null;
  const { uri, width, height } = r.assets[0];
  const lado = Math.min(width, height);
  let ctx = ImageManipulator.manipulate(uri);
  // En la web no hay editor de recorte: se recorta el cuadrado central.
  if (width && height && width !== height) {
    ctx = ctx.crop({ originX: Math.round((width - lado) / 2), originY: Math.round((height - lado) / 2), width: lado, height: lado });
  }
  const imagen = await (lado > LADO ? ctx.resize({ width: LADO, height: LADO }) : ctx).renderAsync();
  const final = await imagen.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  const res = await fetch(final.uri);
  return Platform.OS === 'web' ? res.blob() : res.arrayBuffer();
}

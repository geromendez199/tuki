import AsyncStorage from '@react-native-async-storage/async-storage';

// El almacenamiento puede fallar en navegadores privados o con datos bloqueados: nunca rompe la app.
export async function leer<T>(clave: string, respaldo: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(clave);
    return raw ? (JSON.parse(raw) as T) : respaldo;
  } catch {
    return respaldo;
  }
}

export async function guardar(clave: string, valor: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin persistencia: la sesión sigue funcionando en memoria.
  }
}

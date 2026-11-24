// Sesión cifrada en Android e iOS (patrón recomendado por Supabase para Expo).
// SecureStore no admite valores de más de 2048 bytes: se guarda ahí una clave AES-256 nueva en cada escritura
// y la sesión cifrada (AES-CTR) va en AsyncStorage.
import 'react-native-get-random-values';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as aesjs from 'aes-js';

const OPCIONES: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

// SecureStore solo acepta claves alfanuméricas, ".", "-" y "_".
const claveSegura = (k: string) => k.replace(/[^A-Za-z0-9._-]/g, '_');

class AlmacenSesionCifrado {
  private async cifrar(clave: string, valor: string): Promise<string> {
    const llave = crypto.getRandomValues(new Uint8Array(32));
    const cifrador = new aesjs.ModeOfOperation.ctr(llave, new aesjs.Counter(1));
    const bytes = cifrador.encrypt(aesjs.utils.utf8.toBytes(valor));
    await SecureStore.setItemAsync(claveSegura(clave), aesjs.utils.hex.fromBytes(llave), OPCIONES);
    return aesjs.utils.hex.fromBytes(bytes);
  }

  private async descifrar(clave: string, valor: string): Promise<string | null> {
    const llaveHex = await SecureStore.getItemAsync(claveSegura(clave), OPCIONES);
    if (!llaveHex) return null;
    const cifrador = new aesjs.ModeOfOperation.ctr(aesjs.utils.hex.toBytes(llaveHex), new aesjs.Counter(1));
    return aesjs.utils.utf8.fromBytes(cifrador.decrypt(aesjs.utils.hex.toBytes(valor)));
  }

  async getItem(clave: string): Promise<string | null> {
    const cifrado = await AsyncStorage.getItem(clave);
    if (!cifrado) return null;
    try {
      return await this.descifrar(clave, cifrado);
    } catch {
      // Datos corruptos o llave perdida (por ejemplo, tras restaurar un backup): se descarta la sesión.
      await this.removeItem(clave);
      return null;
    }
  }

  async setItem(clave: string, valor: string): Promise<void> {
    const cifrado = await this.cifrar(clave, valor);
    await AsyncStorage.setItem(clave, cifrado);
  }

  async removeItem(clave: string): Promise<void> {
    await AsyncStorage.removeItem(clave);
    await SecureStore.deleteItemAsync(claveSegura(clave), OPCIONES);
  }
}

export const almacenSesion = new AlmacenSesionCifrado();

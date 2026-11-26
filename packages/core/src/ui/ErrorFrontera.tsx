import React from 'react';
// Si una pantalla falla al renderizar, se muestra una salida clara en vez de una pantalla en blanco.
import { Platform, View } from 'react-native';

// Se publicó una versión nueva mientras la app estaba abierta: el archivo de la pantalla cambió de nombre y el viejo
// ya no existe. Recargar trae la versión nueva. Se recarga sola una vez cada 30 s como máximo (sin bucles).
const VERSION_VIEJA = /Requiring unknown module|Unexpected token '<'|Loading chunk|ChunkLoadError|dynamically imported module/i;
const CLAVE_RECARGA = 'tuki.recarga_por_version';

function recargarPorVersion(error: Error): boolean {
  if (Platform.OS !== 'web' || !VERSION_VIEJA.test(error.message)) return false;
  try {
    const ultima = Number(globalThis.sessionStorage.getItem(CLAVE_RECARGA) ?? 0);
    if (Date.now() - ultima < 30_000) return false;
    globalThis.sessionStorage.setItem(CLAVE_RECARGA, String(Date.now()));
  } catch {
    // Sin sessionStorage (modo privado estricto): se recarga igual; el botón queda como salida.
  }
  globalThis.location.reload();
  return true;
}
import { EstadoVacio } from './Estados';
import { Boton } from './Boton';

interface Estado {
  error: Error | null;
}

export class ErrorFrontera extends React.Component<{ children: React.ReactNode }, Estado> {
  state: Estado = { error: null };

  static getDerivedStateFromError(error: Error): Estado {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (recargarPorVersion(error)) return;
    // Registro estructurado: queda en la consola del dispositivo y en los logs del navegador.
    console.error(JSON.stringify({ evento: 'error_render', mensaje: error.message, pila: info.componentStack?.slice(0, 500) }));
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <EstadoVacio
          icono="alerta"
          titulo="Algo se rompió en esta pantalla"
          texto="Tus pedidos y reclamos están a salvo en el servidor. Probá abrirla de nuevo."
          accion={<Boton texto="Volver a intentar" icono="reiniciar" ancho onPress={() => (Platform.OS === 'web' ? globalThis.location.reload() : this.setState({ error: null }))} />}
        />
      </View>
    );
  }
}

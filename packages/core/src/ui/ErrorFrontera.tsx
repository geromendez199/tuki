// Si una pantalla falla al renderizar, se muestra una salida clara en vez de una pantalla en blanco.
import React from 'react';
import { View } from 'react-native';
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
          accion={<Boton texto="Volver a intentar" icono="reiniciar" ancho onPress={() => this.setState({ error: null })} />}
        />
      </View>
    );
  }
}

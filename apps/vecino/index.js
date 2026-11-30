// Entrada de la app. Antes de cargar las pantallas, instala un manejador de errores: si algo falla al arrancar
// en el teléfono, se muestra el error en pantalla (para poder diagnosticarlo) en vez de cerrarse sin aviso.
const { Alert } = require('react-native');

const anterior = global.ErrorUtils && global.ErrorUtils.getGlobalHandler && global.ErrorUtils.getGlobalHandler();
let mostrado = false;
if (global.ErrorUtils && global.ErrorUtils.setGlobalHandler) {
  global.ErrorUtils.setGlobalHandler((error, fatal) => {
    if (fatal && !mostrado) {
      mostrado = true;
      const texto = `${(error && error.message) || String(error)}\n\n${String((error && error.stack) || '').slice(0, 900)}`;
      try {
        Alert.alert('Tuki no pudo abrir', texto);
        return;
      } catch (e) {
        // Si ni siquiera se puede mostrar el aviso, sigue el comportamiento normal.
      }
    }
    if (anterior) anterior(error, fatal);
  });
}

require('expo-router/entry');

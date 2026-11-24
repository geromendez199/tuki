// Traduce errores de red, sesión y servidor a mensajes claros para la persona.
// Los mensajes de validación vienen escritos en español desde las funciones del servidor.
export type TipoError =
  | 'sin_conexion'
  | 'acceso_desactivado'
  | 'sesion'
  | 'permiso'
  | 'validacion'
  | 'no_encontrado'
  | 'servidor';

export class ErrorTuki extends Error {
  constructor(public tipo: TipoError, mensaje: string, public causa?: unknown) {
    super(mensaje);
    this.name = 'ErrorTuki';
  }
}

interface ErrorConCodigo {
  code?: string;
  message?: string;
  status?: number;
  name?: string;
}

const RED = /network request failed|failed to fetch|networkerror|load failed|fetch failed|timeout/i;

export function aErrorTuki(e: unknown): ErrorTuki {
  if (e instanceof ErrorTuki) return e;
  const err = (e ?? {}) as ErrorConCodigo;
  const mensaje = typeof err.message === 'string' ? err.message : '';

  if (RED.test(mensaje) || err.name === 'AuthRetryableFetchError') {
    return new ErrorTuki('sin_conexion', 'Sin conexión. Revisá tu internet y probá de nuevo.', e);
  }
  if (err.code === 'anonymous_provider_disabled') {
    return new ErrorTuki(
      'acceso_desactivado',
      'El acceso sin cuenta todavía no está habilitado en el servidor de Tuki. Podés mirar los locales, pero para pedir hace falta habilitarlo.',
      e,
    );
  }
  switch (err.code) {
    case '28000':
    case 'PGRST301':
    case 'PGRST303':
      return new ErrorTuki('sesion', 'Tu sesión venció. Volvé a intentarlo.', e);
    case '42501':
      return new ErrorTuki('permiso', mensaje && !mensaje.startsWith('permission denied') ? mensaje : 'No tenés permiso para hacer esto.', e);
    case 'P0001':
    case '22023':
      return new ErrorTuki('validacion', mensaje || 'Revisá los datos e intentá de nuevo.', e);
    case 'P0002':
    case 'PGRST116':
      return new ErrorTuki('no_encontrado', mensaje || 'No encontramos lo que buscabas.', e);
  }
  if (err.status === 401) return new ErrorTuki('sesion', 'Tu sesión venció. Volvé a intentarlo.', e);
  return new ErrorTuki('servidor', 'Algo falló de nuestro lado. Probá de nuevo en unos segundos.', e);
}

export function mensajeDeError(e: unknown): string {
  return aErrorTuki(e).message;
}

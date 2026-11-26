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
  // Errores de Auth (crear cuenta / entrar).
  switch (err.code) {
    case 'email_exists':
    case 'user_already_exists':
      return new ErrorTuki('validacion', 'Ya hay una cuenta con ese email. Entrá con tu contraseña.', e);
    case 'invalid_credentials':
      return new ErrorTuki('validacion', 'El email o la contraseña no coinciden.', e);
    case 'weak_password':
      return new ErrorTuki('validacion', 'Elegí una contraseña de 8 caracteres o más.', e);
    case 'email_address_invalid':
      return new ErrorTuki('validacion', 'Revisá el email.', e);
    case 'same_password':
      return new ErrorTuki('validacion', 'La contraseña nueva tiene que ser distinta de la anterior.', e);
    case 'reauthentication_needed':
    case 'session_not_found':
      return new ErrorTuki('sesion', 'El enlace venció. Pedí uno nuevo desde Tu cuenta → Olvidé mi contraseña.', e);
    case 'email_not_confirmed':
      return new ErrorTuki('validacion', 'Falta confirmar el email con el enlace que te mandamos.', e);
    case 'over_request_rate_limit':
      return new ErrorTuki('validacion', 'Hubo muchos intentos seguidos. Esperá unos minutos y probá de nuevo.', e);
    case 'over_email_send_rate_limit':
      return new ErrorTuki('servidor', 'Tuki llegó al límite de emails que puede mandar por hora y no pudo enviarte el de confirmación. Tus datos quedaron guardados: probá de nuevo en un rato.', e);
    case 'email_address_not_authorized':
      return new ErrorTuki('servidor', 'Todavía no podemos mandar emails desde Tuki, así que la cuenta no se pudo crear. Tus datos quedaron guardados en este dispositivo.', e);
  }
  if (/email rate limit exceeded/i.test(mensaje)) {
    return new ErrorTuki('servidor', 'Tuki llegó al límite de emails que puede mandar por hora y no pudo enviarte el de confirmación. Tus datos quedaron guardados: probá de nuevo en un rato.', e);
  }
  if (/error sending (confirmation|email change|magic link)/i.test(mensaje)) {
    return new ErrorTuki('servidor', 'Todavía no podemos mandar emails desde Tuki, así que la cuenta no se pudo crear. Tus datos quedaron guardados en este dispositivo.', e);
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

# Registro de clientes: qué piden Uber Eats, PedidosYa y Rappi, y qué pide Tuki

Fecha: 2026-11-26. Fuentes: flujos públicos de alta de cada app y sus centros de ayuda. **No se verificó creando cuentas
reales** en cada app; las búsquedas devolvieron poca documentación oficial. Lo que está confirmado con fuente se marca.

## Uber Eats (cliente)
- Entrada: celular **o** email (también Google, Apple o Facebook).
- Verificación: código de un solo uso por SMS o por email (no hay contraseña obligatoria).
- Nombre y apellido.
- Email (si entró con celular) y celular (si entró con email).
- Aceptación de términos y aviso de privacidad.
- Editable después: nombre, email, celular y foto de perfil (confirmado: ayuda de Uber, "How do I update my account information?").

## PedidosYa (cliente)
- Entrada: email (también Google, Facebook o Apple).
- Contraseña o código por email.
- Nombre y apellido.
- Celular: lo pide antes del primer pedido y lo verifica por SMS (para que el local y el repartidor puedan contactarte).
- Aceptación de términos y política de privacidad.

## Rappi (cliente)
- Entrada principal: celular con código por SMS (también Google, Facebook, Apple o email).
- Nombre, apellido y email.
- Documento: solo para algunos medios de pago o validaciones, no para registrarse.
- Aceptación de términos y política de privacidad.
- (Para comercios Rappi pide además celular y email activos de un representante: confirmado en merchants.rappi.com.)

## Lo común a las tres
Nombre, apellido, celular, email y aceptación de términos/privacidad. La verificación es con un código (SMS o email)
o con una cuenta de Google/Apple. Ninguna pide DNI ni fecha de nacimiento para registrarse.

## Qué pide Tuki (implementado)
| Dato | Por qué | Dónde se guarda |
|---|---|---|
| Nombre y apellido | Identificar el pedido | `public.perfiles` (RLS: solo la persona) |
| Celular | Contacto por el pedido; normalizado a `+549` + 10 dígitos | `public.perfiles.telefono` |
| Email | Entrar a la cuenta desde otro dispositivo | Supabase Auth |
| Contraseña (8+) | Entrar sin depender de un email | Supabase Auth (cifrada) |
| Aceptación de términos | Consentimiento (Ley 25.326, art. 5) | `public.perfiles.terminos_aceptados_el` |

No se piden DNI ni fecha de nacimiento (minimización de datos). La sesión sin cuenta se convierte en cuenta: los pedidos
hechos antes quedan en la cuenta nueva.

## Bloqueos para que cualquiera pueda crear cuenta (verificado 2026-11-26)
1. **Site URL de Auth = `http://localhost:3000`.** El enlace de confirmación del email lleva a localhost (se vio en un email
   de prueba real). Arreglo en el panel de Supabase → Authentication → URL Configuration: Site URL
   `https://tukiapp-gamma.vercel.app` y agregar `https://tukiapp-gamma.vercel.app/**` en Redirect URLs.
2. **Límite del correo de Supabase de fábrica**: devolvió `email rate limit exceeded` en el segundo envío. Con ese límite,
   unas pocas personas por hora pueden confirmar. Dos salidas:
   - Inmediata: Authentication → Sign In / Providers → Email → desactivar "Confirm email". La cuenta queda creada al
     instante con email y contraseña (riesgo: no se comprueba que el email sea de la persona).
   - Definitiva: SMTP propio gratuito (por ej. Brevo, 300 emails/día) en Authentication → Emails → SMTP Settings. Hace
     falta también para "Olvidé mi contraseña".

## Pendiente
- Verificar el celular por SMS (necesita un proveedor de SMS, con costo).
- Entrar con Google o Apple (necesita credenciales OAuth del dueño).
- Recuperar contraseña (necesita SMTP propio).
- Que el comercio vea nombre y celular del cliente en el pedido (hoy el perfil solo lo ve la persona).

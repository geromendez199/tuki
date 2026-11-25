# Auditoría de seguridad

| Área | Estado | Evidencia |
|---|---|---|
| RLS en todas las tablas expuestas | OK | Supabase advisors; tablas sin política (`auditoria_admin`, `intentos_codigo`, `invitaciones`) solo se acceden por funciones. |
| Funciones `SECURITY DEFINER` | OK | Todas validan `auth.uid()` o los roles en su cuerpo; `search_path` fijo. `turnos_libres` es pública a propósito y solo devuelve horarios libres. |
| Aislamiento entre usuarios, locales y repartidores | Probado | `supabase/tests/favoritos.sql` y `supabase/tests/repartidores.sql`: el segundo repartidor no ve ni toma el pedido; un cliente no lista ni se autoaprueba. |
| Escalación de privilegios | OK | Atención solo por código de un solo uso (hash SHA-256) con límite de intentos (`intentos_codigo`). |
| Secretos | OK | El cliente solo usa la clave publicable; no hay service role en el código. |
| Cabeceras HTTP | OK | nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy, HSTS. |
| XSS | Bajo riesgo | React Native Web no usa `dangerouslySetInnerHTML`; los textos se renderizan como texto. |
| CSRF | No aplica | Sin cookies de sesión: el token viaja en la cabecera Authorization. |
| Validación de entradas | En servidor | Checks de tabla y validaciones en las funciones RPC (longitudes, enums, estados). |

## Pendientes (requieren acción del dueño)
1. Activar la protección de contraseñas filtradas en Supabase Auth (panel).
2. Configurar las URLs de redirección de Auth (dominio de producción) para el login por email.
3. CSP: falta relevar los orígenes (Supabase, teselas de mapa, imágenes de terceros) antes de activarla sin romper nada.
4. Fotos de productos enlazadas desde un tercero: si cambian o desaparecen, la ficha queda sin imagen. Recomendado: copiarlas a Storage propio con el permiso del comercio.

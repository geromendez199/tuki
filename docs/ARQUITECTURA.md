# Arquitectura de TukiApp

## Decisión de plataforma
**Expo (React Native) + Expo Router + React Native Web**, monorepo con npm workspaces. Una sola base de lógica y diseño para Android, iOS y web; componentes nativos reales en los teléfonos (no una web encapsulada). Se conservó el stack existente: Capacitor o nativo puro duplicarían lógica sin beneficio para este producto.

```
apps/
  vecino/      app de vecinos (Expo Router, rutas en src/app)
  comercio/    Tuki Comercio: personal de locales y Atención
packages/
  core/        @tuki/core, compartido por las dos apps
    src/domain/    reglas puras y tipadas (sin React): totales, propuestas, estados, horarios, búsqueda, alta
    src/backend/   cliente Supabase, sesión cifrada, API tipada, consultas con caché y tiempo real, errores
    src/state/     almacenamiento local y carrito
    src/ui/        design system: tokens, tema claro/oscuro, componentes, íconos, logo, portadas
    src/arte/      algoritmo generativo "Cuadras"
supabase/
  migrations/  esquema, RLS, funciones (versionado)
  tests/       pruebas SQL con usuarios impersonados
docs/          estado, arquitectura, diseño, contenido, arte
```

## Flujo de datos

El inicio web abre el catálogo para visitas nuevas y conserva el enrutamiento por modo guardado. El export público de Vercel omite el marco Revisión. La búsqueda usa el catálogo en caché y muestra de a 20 resultados.

1. **Lecturas:** React Query (`backend/consultas.tsx`) con caché (30 s, catálogo 5 min), reintentos solo para errores de red o servidor y revalidación al volver a primer plano.
2. **Tiempo real:** canales de Supabase sobre `pedidos`, `pedido_eventos`, `casos` y `caso_eventos`; cada cambio invalida la consulta correspondiente. La RLS también filtra los eventos de tiempo real.
3. **Escrituras:** siempre por RPC. El cliente nunca manda precios ni totales: manda ids y cantidades, y el servidor calcula.
4. **Idempotencia:** `crear_pedido` recibe un `intento_id`; el carrito lo conserva mientras no cambie. `avanzar_pedido` recibe el estado esperado (`p_desde`), así un doble toque no salta dos pasos. Abrir un reclamo con uno ya abierto devuelve el existente.
5. **Errores:** `backend/errores.ts` traduce red, sesión, permisos y validaciones a mensajes en español; los de validación vienen escritos desde el servidor.

## Seguridad
- Cliente con la clave **publicable** únicamente (`backend/config.ts`).
- Sesión: en Android/iOS, clave AES-256 aleatoria en SecureStore (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`) y sesión cifrada en AsyncStorage (patrón oficial de Supabase); en web, localStorage. Renovación del token pausada en segundo plano.
- Roles: `operadores` y `miembros_local`, otorgados solo por `canjear_invitacion` con códigos de un solo uso por hash SHA-256, con vencimiento y límite de intentos.
- Funciones de permisos en el esquema `privado`, fuera de la API REST.

## Decisiones registradas
| Decisión | Motivo |
|---|---|
| Pago en efectivo como único medio | Es real hoy; simular una tarjeta violaría el principio de cero simulaciones. |
| Sesión anónima para vecinos | Pedir sin registrarse (requisito del producto); se puede vincular a email más adelante. |
| Personal vinculado por código | Autorización real sin depender de SMTP; códigos rotables. |
| Se quitó el reloj, los escenarios y el actor simulados de Revisión | Las apps usan datos reales; Revisión conserva anchos, índice y notas. |
| Íconos Lucide importados uno por uno | Metro no elimina código no usado; bajó el bundle web de 2,75 MB a 528 KB. |
| Riel lateral desde 1024 px | Una barra inferior estirada en escritorio parece una app de teléfono agrandada. |
| Portadas generativas en lugar de fotos de stock | Ningún local tiene foto todavía; una imagen honesta y propia por comercio. |

## App única con cuatro modos (noviembre 2026)

- `apps/comercio` se eliminó: sus pantallas viven en `apps/vecino/src/app/comercio/` con pestañas propias y el contexto de local en `apps/vecino/src/comercio/contexto.tsx`.
- Rutas por modo: Cliente `/` (pestañas Inicio, Actividad, Ayuda), Repartidor `/repartidor` (Entregas, Cuenta), Comercio `/comercio` (Pedidos, Reclamos, Catálogo/Atención, Cuenta), Administración `/admin` (Altas, Precios, Repartidores; requiere ≥1024 px y rol operador verificado en servidor).
- Entrada: `/bienvenida` la primera vez; `/modo` para cambiar; `/cuenta` para crear cuenta o entrar con email. El modo recordado (`packages/core/src/state/modo.ts`) es preferencia de vista, nunca permiso.
- Una sola identidad: la sesión anónima se convierte en cuenta con email (`updateUser`) y conserva el mismo usuario. Roles: `operadores`, `miembros_local`, `repartidores` (con estado de aprobación), todos asignados por funciones del servidor.
- Reparto: `pedidos.repartidor_id`; toma atómica con `tomar_entrega` (UPDATE condicionado); ofertas sin datos del cliente (`entregas_disponibles`); la dirección se ve solo con la entrega asignada (RLS).

# Publicación en Google Play y App Store

Plan: pagar Apple Developer y Google Play Console a fines de diciembre de 2026. Hasta entonces se deja todo listo para
que ese día solo falte compilar y enviar. Una sola app (`apps/vecino`, identificador `ar.rafaela.tuki`) con los modos
Cliente, Repartidor, Comercio y Administración.

## Costos
| Qué | Costo | Notas |
|---|---|---|
| Apple Developer Program | USD 99 por año | Obligatorio para App Store. |
| Google Play Console | USD 25, pago único | Obligatorio para Play Store. |
| Expo EAS | Gratis | Plan gratis para compilar (con cola). |
| Dominio `tuki-app.com.ar` | Pagado | Renovar en NIC antes del 26/11/2027. |
| Email de soporte (`contacto@tuki-app.com.ar`) | Gratis | Reenvío de email a Gmail. |

## Antes de pagar (este mes)
### Dueño
- [ ] Decidir cuenta **personal o de empresa** en las dos tiendas. Empresa: el vendedor figura como la razón social, pide número D-U-N-S (gratis, 1 a 2 semanas).
- [ ] Si la cuenta de Google es **personal**: juntar **12 personas con Android** para la prueba cerrada obligatoria de **14 días** antes de publicar.
- [ ] Crear cuenta en **expo.dev** (gratis).
- [ ] Revisión legal de términos y privacidad (`packages/core/src/domain/legal.ts`, publicados en `/legal/*`).
- [ ] Consultar con el contador la facturación de comisiones a comercios.

### Desarrollo
- [x] Paquetes de Expo alineados con el SDK 58 (`expo-doctor` 20/20) y bundle de Android compilado sin errores.
- [x] APIs solo de navegador (location, history, sessionStorage, document) revisadas: todas protegidas por `Platform.OS === 'web'`.
- [ ] **Probar la app nativa en teléfonos reales** (hasta ahora todo se probó en la web). Revisar lo pensado para navegador: enlaces de WhatsApp, recarga por versión nueva, recuperar contraseña, mapa, almacenamiento de sesión.
- [ ] Email de soporte que reciba mensajes (`contacto@tuki-app.com.ar` → Gmail).
- [ ] Que los enlaces de `tuki-app.com.ar` (por ejemplo recuperar contraseña) abran la app: `apple-app-site-association` y `assetlinks.json`.
- [x] "Borrar mis datos" (Ayuda) borra la cuenta entera: elimina el usuario de autenticación; perfil, direcciones, favoritos y avisos se borran en cascada; pedidos, turnos y reclamos quedan sin datos personales (verificado 28/11).
- [x] Página pública para eliminar la cuenta: `https://tuki-app.com.ar/legal/eliminar-cuenta` (va en el formulario de Google). Enlazada en el pie.
- [ ] Cuenta de prueba para revisores de Apple y Google, con código de comercio.
- [ ] Capturas: iPhone 6,9" y 6,5", iPad 13" (o quitar `supportsTablet`), Android; imagen destacada de Play 1024×500.
- [ ] Formularios: seguridad de datos (Google), privacidad (Apple), clasificación por edad.

## Después de pagar
1. `npx eas-cli@latest init` en `apps/vecino` (agrega el `projectId`).
2. Google Play: crear la app, prueba cerrada con los 12 testers (si la cuenta es personal), Play App Signing.
3. Apple: App ID `ar.rafaela.tuki`; EAS gestiona certificados y perfiles; TestFlight.
4. Compilar y enviar:

```bash
cd apps/vecino && npx eas-cli@latest build --profile production --platform all
```

```bash
cd apps/vecino && npx eas-cli@latest submit --profile production --platform all
```

Tiempos de revisión: Apple suele tardar 1 a 3 días; Google, de horas a varios días.

## Riesgos de rechazo
- **Apple 4.2 (funcionalidad mínima / web dentro de una app):** la app es React Native, pero tiene que verse y andar como nativa en iPhone.
- **Contenido real:** el revisor tiene que poder pedir o consultar algo con locales y horarios reales.
- **Pagos:** efectivo por productos físicos y servicios, sin comisión de las tiendas.
- **Inicio de sesión con Apple:** no hace falta mientras no haya inicio con Google, Facebook u otra red social.

## Ficha de la tienda (borrador)
**Nombre:** Tuki
**Subtítulo (iOS, 30):** Comercios de Rafaela
**Descripción corta (Play, 80):** Pedí a comercios de Rafaela, retirá o recibí, y pagá en efectivo.
**Descripción:**
Tuki te conecta con los comercios, prestadores y lugares de Rafaela.

- Buscá productos y servicios de la ciudad en un solo lugar.
- Armá tu pedido y retiralo en el local; pagás en efectivo.
- Consultá servicios por WhatsApp o reservá turnos donde el negocio los tome.
- Seguí tu pedido y, si algo sale mal, reclamalo desde la app: una persona de Tuki se ocupa.

**Categoría:** Compras (iOS) · Compras (Play)
**Clasificación:** apta para todo público; sin compras dentro de la app.

## Seguridad de datos (Google) y privacidad (Apple)
| Dato | Se recopila | Para qué | Compartido | Vinculado a la persona |
|---|---|---|---|---|
| Identificador de sesión | Sí | Funcionamiento | No | Sí |
| Nombre, apellido, celular, email (si crea cuenta) | Sí | Cuenta, contacto por pedidos y turnos | Con el negocio del pedido o turno | Sí |
| Dirección de entrega | Solo en envíos | Entregar el pedido | Con el local del pedido | Sí |
| Pedidos, turnos, reclamos, favoritos | Sí | Funcionamiento, atención | No | Sí |
| Foto de perfil y fecha de nacimiento (opcionales) | Sí, si la persona la agrega | Perfil | No | Sí |
| Ubicación precisa, contactos, micrófono | No | — | — | — |
| Datos de pago | No (efectivo) | — | — | — |

Cifrado en tránsito: sí (HTTPS). Eliminación: desde la app (Ayuda → Borrar mis datos) y por email.

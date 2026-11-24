# Preparación para Google Play y App Store

## Qué ya está listo en el código
| Ítem | Vecino (`apps/vecino`) | Comercio (`apps/comercio`) |
|---|---|---|
| Identificador | `ar.rafaela.tuki` | `ar.rafaela.tuki.comercio` |
| Versión / build | 1.0.0 · versionCode 1 · buildNumber 1 (EAS los incrementa en producción) | igual |
| Íconos | ícono iOS, adaptativo Android (frente, fondo, monocromo para Android 13+) | igual |
| Splash | logo sobre papel `#FBF8F1`; variante oscura `#0B1424` | igual |
| Tema | claro/oscuro según el sistema (`userInterfaceStyle: automatic` + `expo-system-ui`) | igual |
| iPad | soportado (`supportsTablet`), layout con columna de lectura y riel lateral | igual |
| Android | "atrás" predictivo habilitado (Android 14+), edge-to-edge del SDK | igual |
| Permisos Android | solo `INTERNET` y `VIBRATE`; se eliminan explícitamente audio, almacenamiento, superposición y biométricos | igual |
| Backups Android | SecureStore excluido del backup (las claves no sobreviven a una restauración; la app lo maneja) | igual |
| iOS cifrado | `ITSAppUsesNonExemptEncryption = false` (solo HTTPS y cifrado de la sesión local: exento) | igual |
| iOS privacidad | `PrivacyInfo.xcprivacy` con `UserDefaults` (CA92.1) | igual |
| Deep links | esquema `tuki://` | `tuki-comercio://` |
| EAS | `eas.json`: development (dev client, APK / simulador), preview (APK interno), production (AAB, autoincremento) | igual |

Verificación: `expo prebuild` genera los proyectos de Android e iOS sin advertencias. El APK release de la app de vecinos se compiló localmente con Gradle (ver `docs/ESTADO.md`).

## Lo que falta y solo puede hacer el dueño
1. **Cuenta de Expo** y `npx eas-cli@latest init` dentro de cada app (agrega el `projectId` a `app.json`).
2. **Google Play Console** (pago único de USD 25): crear las dos apps, firmar con *Play App Signing* (EAS genera y guarda el keystore).
3. **Apple Developer Program** (USD 99 por año): crear los App IDs `ar.rafaela.tuki` y `ar.rafaela.tuki.comercio`; EAS gestiona certificados y perfiles.
4. **Política de privacidad pública** (URL obligatoria en las dos tiendas): completar `docs/PRIVACIDAD.md` con responsable y email, revisarla con un abogado y publicarla.
5. **Activar sesiones anónimas en Supabase**, si no la app no permite pedir y la revisión de Apple la rechaza por no funcionar.
6. **Cuenta de prueba para revisores**: un código de invitación de comercio para que Apple y Google puedan probar Tuki Comercio.

Comandos, una vez hecho lo anterior:

```bash
cd apps/vecino && npx eas-cli@latest build --profile preview --platform android
cd apps/vecino && npx eas-cli@latest build --profile production --platform all
cd apps/vecino && npx eas-cli@latest submit --profile production --platform all
```

## Ficha de la tienda (borrador para revisar)
**Nombre:** Tuki
**Subtítulo (iOS, 30 caracteres):** Pedí al barrio, en Rafaela
**Descripción corta (Play, 80):** Pedí a comercios de Rafaela, pagá en efectivo y resolvé reclamos con una persona.
**Descripción:**
Tuki te conecta con los comercios de tu barrio en Rafaela.

- ¿Qué pedimos? Decinos cuántos son y cuánto quieren gastar, y te armamos opciones de un solo local.
- Envío o retiro, con el total claro antes de confirmar.
- Pagás en efectivo al recibir o al retirar.
- Seguís tu pedido paso a paso.
- Si falta algo, lo reclamás desde el pedido: te lo traen o te devuelven la plata, y una persona de Tuki se ocupa.

**Categoría:** Comida y bebida (iOS) · Comida y bebida (Play)
**Clasificación de contenido:** apta para todo público; sin compras dentro de la app.

**Tuki Comercio, descripción corta:** Recibí y prepará los pedidos de tu local, y seguí los reclamos.

## Formulario de seguridad de datos (Google Play) y etiquetas de privacidad (Apple)
| Dato | Se recopila | Para qué | Compartido con terceros | Vinculado a la persona |
|---|---|---|---|---|
| Identificador de sesión | Sí | Funcionamiento de la app | No | Sí |
| Dirección de entrega (calle, altura, referencia, barrio) | Sí, solo en envíos | Entregar el pedido; la ve el local | Solo con el local del pedido | Sí |
| Historial de pedidos y reclamos | Sí | Funcionamiento, atención al cliente | No | Sí |
| Ubicación precisa, contactos, fotos, micrófono | No | No | No | No |
| Datos de pago | No (efectivo) | No | No | No |

Cifrado en tránsito: sí (HTTPS). Eliminación de datos a pedido: definir el canal antes de publicar (ver `docs/PRIVACIDAD.md`).

## Capturas de pantalla
Se arman con la skill `app-store-screenshots` cuando haya comercios reales. La skill exige aprobar primero el guion (texto de cada captura) y usar solo pruebas reales; tampoco permite precios en las capturas de App Store.

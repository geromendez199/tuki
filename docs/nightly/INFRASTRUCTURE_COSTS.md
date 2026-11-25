# Infraestructura y costos (objetivo USD 0)

## Límites de referencia (verificar en las páginas oficiales antes de decidir)
- **Supabase Free:** base de datos de 500 MB, Storage de 1 GB, egress de 5 GB/mes, 50.000 MAU, 2 M de mensajes de Realtime y 200 conexiones, 500.000 invocaciones de Edge Functions. El proyecto se **pausa tras 7 días sin actividad**. Fuente: supabase.com/pricing.
- **Vercel Hobby:** pensado para **uso personal y no comercial** (vercel.com/docs/plans/hobby). Tiene cuotas mensuales de transferencia y de invocaciones. Tuki es un sitio estático: no usa funciones serverless.

## Mediciones reales (esta noche)
- Primera visita: unos 460 KB de JS y HTML comprimidos, más 121 KB de fuentes. Desde hoy, las visitas repetidas reutilizan la caché (assets inmutables).
- Catálogo completo: 25 KB comprimidos con 2 locales y 428 productos, unos 12 KB por local.
- Fotos de El Yagua: se sirven desde el almacenamiento de su propia tienda. No consumen el egress de Tuki, pero dependen de un tercero.

## Estimación mensual (supuestos: 3 sesiones por usuario y semana; 2 cargas de catálogo de ~12 KB por local en cada sesión; ~50 KB por sesión en pedidos, turnos y sesión; caché del navegador activa)

Fórmula del egress: usuarios × 3 × 4,3 × (2 × locales × 12 KB + 50 KB). Son estimaciones, no mediciones de uso real.
| Escenario | Egress Supabase | Transferencia Vercel | Base de datos | ¿Gratis? |
|---|---|---|---|---|
| 10 usuarios / 1 local | ~0,01 GB | < 0,1 GB | < 10 MB | Sí |
| 50 / 5 | ~0,1 GB | ~0,3 GB | < 20 MB | Sí |
| 100 / 10 | ~0,4 GB | ~0,6 GB | < 30 MB | Sí (~7% del egress) |
| 250 / 25 | ~2 GB | ~1,5 GB | < 60 MB | Sí, pero al 40% del egress |
| 500 / 50 | ~7,7 GB | ~3 GB | < 120 MB | **No**: el egress de Supabase supera los 5 GB |
| 1.000 / 100 | ~30 GB | ~6 GB | < 250 MB | **No** |

**Lo primero que se agota:** el egress de Supabase, porque el catálogo completo crece con la cantidad de locales. La mitigación ya identificada es paginar el catálogo por local o rubro (cargar la ficha bajo demanda); conviene hacerla antes de pasar los 25 locales.

## Riesgos de costo y condiciones
1. **Uso comercial en Vercel Hobby:** no está permitido. Opciones sin costo: Cloudflare Pages (sitio estático, sin límite de transferencia en el plan gratuito, uso comercial permitido) o mantener Vercel solo para pruebas. La migración es reversible (solo cambia dónde se publica `dist`), pero **requiere tu autorización**.
2. **Pausa por inactividad** de Supabase Free a los 7 días sin uso. No generar tráfico artificial para evitarla (lo prohíben las condiciones).
3. **Emails de Auth:** el SMTP incluido tiene un límite muy bajo por hora; para usuarios reales hace falta un SMTP propio.

## Alertas sugeridas
Revisar el dashboard de uso de Supabase una vez por semana; actuar al 50% (revisar), al 75% (paginar el catálogo) y al 90% (activar el modo CONSERVATION del Economy Engine).

# Próximos pasos (por prioridad)

1. **Decidir el hosting comercial** (Vercel Hobby no permite uso comercial). Propuesta: Cloudflare Pages, gratuito y con uso comercial permitido; migración reversible. Necesita tu autorización.
2. **Auth:** configurar las URLs de redirección y un SMTP propio para que el login por email funcione con usuarios reales; activar la protección de contraseñas filtradas.
3. **Revisar y fusionar** esta rama a `main` (Vercel genera el preview automáticamente).
4. **Paginar el catálogo** antes de pasar los 25 locales (egress de Supabase).
5. **Rendimiento:** dividir el bundle y aliviar las fuentes (ver `PERFORMANCE.md`).
6. **Fotos propias** en Supabase Storage (comprimidas a 80–180 KB) en lugar de enlaces a terceros.
7. **ESLint** con reglas mínimas (React hooks, imports) y su paso en CI.
8. **Dividir `api.ts`** por dominio, con pruebas de contrato.
9. **Requisitos NOT_STARTED** sin dependencias externas: reseñas, chat interno, agenda del comercio y edición de productos por el comercio.
10. **Prueba en dispositivos reales:** Safari en iPhone y Chrome en Android.

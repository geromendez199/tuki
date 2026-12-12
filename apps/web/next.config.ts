import type { NextConfig } from 'next';

const esDesarrollo = process.env.NODE_ENV !== 'production';

// Proyecto Supabase (API REST/Auth/Realtime y Storage). Se deriva de la URL pública para no repetirla.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : '*.supabase.co';
// Esquemas de la CSP según la URL configurada: https/wss con Supabase real; http/ws solo si la URL es http (mock de las pruebas e2e).
const esquemaHttp = supabaseUrl.startsWith('http://') ? 'http' : 'https';
const esquemaWs = esquemaHttp === 'http' ? 'ws' : 'wss';

// CSP. Next inyecta scripts en línea para hidratar, y sin nonce por petición hace falta 'unsafe-inline' en script-src.
// No hay pasarela de pago ni iframes: solo el propio sitio y el proyecto Supabase (API, Storage y Realtime).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${esDesarrollo ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${esquemaHttp}://${supabaseHost}`,
  "font-src 'self' data:",
  `connect-src 'self' ${esquemaHttp}://${supabaseHost} ${esquemaWs}://${supabaseHost}${esDesarrollo ? ' ws://localhost:*' : ''}`,
  "frame-src 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

const headersSeguridad = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'Content-Security-Policy', value: csp },
];

const nextConfig: NextConfig = {
  // @tuki/core es TypeScript fuente del monorepo: Next lo compila junto con la app.
  transpilePackages: ['@tuki/core'],
  poweredByHeader: false,
  // Las páginas /privacidad y /terminos leen docs/*.md en el servidor: se incluyen en el empaquetado.
  outputFileTracingIncludes: { '/privacidad': ['../../docs/PRIVACIDAD.md'], '/terminos': ['../../docs/TERMINOS.md'] },
  reactStrictMode: true,
  images: {
    // AVIF primero (más liviano); WebP para navegadores que no lo soportan.
    formats: ['image/avif', 'image/webp'],
    // Fotos y logos de locales: el bucket es privado y se sirve con URL firmada (/object/sign/).
    remotePatterns: [{ protocol: 'https', hostname: supabaseHost, pathname: '/storage/v1/object/sign/**' }],
  },
  // Única fuente de verdad de los headers de seguridad (vercel.json queda solo con la config de build).
  async headers() {
    return [{ source: '/:path*', headers: headersSeguridad }];
  },
  // Un solo dominio canónico: www redirige al apex con 308 y conserva la ruta y la query.
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.tuki-app.com.ar' }],
        destination: 'https://tuki-app.com.ar/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

import type { NextConfig } from 'next';

const esDesarrollo = process.env.NODE_ENV !== 'production';

// Proyecto Supabase (API REST/Auth/Realtime y Storage). Se deriva de la URL pública para no repetirla.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : '*.supabase.co';

// CSP. Next inyecta scripts en línea para hidratar, y sin nonce por petición hace falta 'unsafe-inline' en script-src.
// Mercado Pago se declara para cuando se active el cobro en línea (SDK, imágenes y redirección al checkout).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://sdk.mercadopago.com${esDesarrollo ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://${supabaseHost} https://*.mlstatic.com https://*.mercadopago.com`,
  "font-src 'self' data:",
  `connect-src 'self' https://${supabaseHost} wss://${supabaseHost} https://api.mercadopago.com https://*.mercadopago.com${esDesarrollo ? ' ws://localhost:*' : ''}`,
  "frame-src https://*.mercadopago.com https://*.mercadopago.com.ar",
  "form-action 'self' https://*.mercadopago.com https://*.mercadopago.com.ar",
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
  reactStrictMode: true,
  images: {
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

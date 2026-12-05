import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // @tuki/core es TypeScript fuente del monorepo: Next lo compila junto con la app.
  transpilePackages: ['@tuki/core'],
  poweredByHeader: false,
  reactStrictMode: true,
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

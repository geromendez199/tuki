import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // @tuki/core es TypeScript fuente del monorepo: Next lo compila junto con la app.
  transpilePackages: ['@tuki/core'],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;

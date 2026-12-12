import type { Metadata, Viewport } from 'next';
import { paleta } from '@tuki/core/src/ui/tokens';
import { Figtree } from 'next/font/google';
import './globals.css';

const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree', display: 'swap' });

// Dirección pública del sitio: se usa para URLs absolutas de Open Graph. Se puede sobrescribir con NEXT_PUBLIC_SITE_URL.
const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tuki-app.com.ar';
const TITULO = 'Tuki · Turnos y reservas';
const DESCRIPCION = 'Reservá canchas y turnos en Argentina: fútbol 5, pádel y tenis.';

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: TITULO,
  description: DESCRIPCION,
  applicationName: 'Tuki',
  icons: { icon: '/icon.svg' },
  formatDetection: { telephone: false },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    siteName: 'Tuki',
    title: TITULO,
    description: DESCRIPCION,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITULO,
    description: DESCRIPCION,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: paleta.papel },
    { media: '(prefers-color-scheme: dark)', color: paleta.noche },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={figtree.variable}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}

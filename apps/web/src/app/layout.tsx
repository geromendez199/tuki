import type { Metadata, Viewport } from 'next';
import { Figtree } from 'next/font/google';
import './globals.css';

const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree', display: 'swap' });

export const metadata: Metadata = {
  title: 'Tuki · Turnos en Rafaela',
  description: 'Reservá canchas y turnos en Rafaela: fútbol, pádel, tenis, básquet y lavaderos.',
  applicationName: 'Tuki',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF8F1' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1424' },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={figtree.variable}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}

import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PanelProvider } from '@/components/panel/PanelProvider';
import { Shell } from '@/components/panel/Shell';

export const metadata: Metadata = {
  title: 'Panel · Tuki',
  description: 'Panel del local con datos de ejemplo.',
  robots: { index: false, follow: false },
};

export default function LayoutPanel({ children }: { children: ReactNode }) {
  return (
    <PanelProvider>
      <Shell>{children}</Shell>
    </PanelProvider>
  );
}

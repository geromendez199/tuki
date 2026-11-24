// Documento raíz de la web: se genera en Node durante el build. Solo metadatos y conexiones tempranas.
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import { SUPABASE_URL } from '@tuki/core/src/backend/config';

export default function Raiz({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  const origen = new URL(SUPABASE_URL).origin;
  return (
    <html lang="es-AR" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="description" content="Comida, tartas y encargos de los comercios de Rafaela, con seguimiento del pedido." />
        <meta name="theme-color" content="#002D69" />
        <link rel="preconnect" href={origen} crossOrigin="anonymous" />
        <link rel="dns-prefetch" href={origen} />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

// Compartir un enlace (requisito 077). Usa la hoja nativa del sistema; en web, Web Share o portapapeles.
import { Platform, Share } from 'react-native';

export type ResultadoCompartir = 'compartido' | 'copiado' | 'cancelado' | 'no_disponible';

export async function compartir(titulo: string, url: string | null): Promise<ResultadoCompartir> {
  const texto = url ? `${titulo} en Tuki: ${url}` : `${titulo} en Tuki`;
  if (Platform.OS !== 'web') {
    try {
      const r = await Share.share({ title: titulo, message: texto, url: url ?? undefined });
      return r.action === Share.dismissedAction ? 'cancelado' : 'compartido';
    } catch {
      return 'no_disponible';
    }
  }
  const nav = (globalThis as { navigator?: Navigator }).navigator;
  if (nav?.share) {
    try {
      await nav.share({ title: titulo, text: `${titulo} en Tuki`, url: url ?? undefined });
      return 'compartido';
    } catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') return 'cancelado';
    }
  }
  if (nav?.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(url ?? texto);
      return 'copiado';
    } catch {
      return 'no_disponible';
    }
  }
  return 'no_disponible';
}

export function urlActual(): string | null {
  if (Platform.OS !== 'web') return null;
  try {
    return globalThis.location?.href ?? null;
  } catch {
    return null;
  }
}

/** Copia un texto tal cual (por ejemplo, un código de acceso). En nativo abre la hoja de compartir. */
export async function copiarTexto(texto: string): Promise<'copiado' | 'compartido' | 'no_disponible'> {
  if (Platform.OS !== 'web') {
    try {
      await Share.share({ message: texto });
      return 'compartido';
    } catch {
      return 'no_disponible';
    }
  }
  const nav = (globalThis as { navigator?: Navigator }).navigator;
  try {
    await nav?.clipboard?.writeText(texto);
    return nav?.clipboard ? 'copiado' : 'no_disponible';
  } catch {
    return 'no_disponible';
  }
}

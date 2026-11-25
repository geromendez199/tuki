// Local con el que opera esta sesión. Sale de los vínculos reales (mis_roles); se recuerda en el dispositivo.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useRoles } from '@tuki/core/src/backend/consultas';
import { guardar, leer } from '@tuki/core/src/state/storage';
import { Chip, GrupoChips } from '@tuki/core/src/ui/Controles';
import type { Roles } from '@tuki/core/src/domain/types';

const CLAVE = 'tuki.comercio.local.v1';

interface LocalCtx {
  roles: Roles | undefined;
  cargandoRoles: boolean;
  localId: string | null;
  localNombre: string | null;
  setLocalId: (id: string) => void;
}

const Ctx = createContext<LocalCtx | null>(null);

export function LocalProvider({ children }: { children: React.ReactNode }) {
  const { data: roles, isLoading } = useRoles();
  const [elegido, setElegido] = useState<string | null>(null);

  useEffect(() => {
    leer<string | null>(CLAVE, null).then((id) => id && setElegido(id));
  }, []);

  const value = useMemo<LocalCtx>(() => {
    const locales = roles?.locales ?? [];
    const actual = locales.find((l) => l.id === elegido) ?? locales[0] ?? null;
    return {
      roles,
      cargandoRoles: isLoading,
      localId: actual?.id ?? null,
      localNombre: actual?.nombre ?? null,
      setLocalId: (id: string) => {
        setElegido(id);
        guardar(CLAVE, id);
      },
    };
  }, [roles, isLoading, elegido]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLocal(): LocalCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLocal debe usarse dentro de LocalProvider');
  return v;
}

export function SelectorLocal() {
  const { roles, localId, setLocalId } = useLocal();
  const locales = roles?.locales ?? [];
  if (locales.length < 2) return null;
  return (
    <GrupoChips etiqueta="Local">
      {locales.map((l) => (
        <Chip key={l.id} texto={l.nombre} seleccionado={l.id === localId} onPress={() => setLocalId(l.id)} />
      ))}
    </GrupoChips>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@tuki/core/src/backend/cliente';
import { soyAdmin } from '@/lib/api/admin';

/** Enlace "Admin Tuki" del pie. Solo aparece si hay sesión y la cuenta es admin_general. */
export function EnlaceAdmin() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let vigente = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!data.session) return;
        const ok = await soyAdmin();
        if (vigente) setVisible(ok);
      })
      .catch(() => {
        // Sin verificación no se muestra el enlace. No hay nada que reintentar en el pie.
      });
    return () => {
      vigente = false;
    };
  }, []);

  if (!visible) return null;
  return (
    <Link href="/admin" className="text-sm text-texto-2 underline underline-offset-4 hover:text-texto">
      Admin Tuki
    </Link>
  );
}

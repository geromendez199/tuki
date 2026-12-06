'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@tuki/core/src/backend/cliente';

type Reserva = {
  id: string;
  codigo: string;
  inicia_en: string;
  termina_en: string;
  estado: string;
  venues: { nombre: string; cities: { zona_horaria: string } | null } | null;
};

const boton = 'inline-flex min-h-12 items-center justify-center rounded-sm px-5 text-base font-semibold disabled:opacity-60';

function fechaHora(iso: string, zona: string): string {
  const d = new Date(iso);
  const locale = zona.startsWith('Europe/') ? 'es-ES' : 'es-AR';
  const dia = new Intl.DateTimeFormat(locale, { timeZone: zona, weekday: 'short', day: 'numeric', month: 'short' }).format(d).replace('.', '');
  const hora = new Intl.DateTimeFormat(locale, { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  return `${dia} · ${hora}`;
}

/** Reservas propias y compartir turno. Sólo se muestra con sesión; la lectura la limita RLS a las reservas de la persona. */
export function MisReservas() {
  const [estado, setEstado] = useState<'cargando' | 'sin_sesion' | 'con_sesion'>('cargando');
  const [reservas, setReservas] = useState<Reserva[] | null>(null);
  const [enlaces, setEnlaces] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!vivo) return;
      if (!data.session) {
        setEstado('sin_sesion');
        return;
      }
      setEstado('con_sesion');
      const { data: filas, error: fallo } = await supabase
        .from('bookings')
        .select('id, codigo, inicia_en, termina_en, estado, venues(nombre, cities(zona_horaria))')
        .gt('termina_en', new Date().toISOString())
        .in('estado', ['pending_payment', 'confirmed'])
        .order('inicia_en');
      if (!vivo) return;
      if (fallo) setError('No pudimos cargar tus reservas. Probá de nuevo.');
      else setReservas((filas ?? []) as unknown as Reserva[]);
    });
    return () => {
      vivo = false;
    };
  }, []);

  if (estado === 'cargando') return null;
  if (estado === 'sin_sesion') {
    return (
      <section aria-labelledby="mis-reservas-ingreso" className="flex flex-col gap-3 rounded-sm border border-linea bg-marca-suave p-5">
        <h2 id="mis-reservas-ingreso" className="text-lg font-bold text-texto">Tus reservas</h2>
        <p className="text-base text-texto-2">Iniciá sesión con tu DNI para ver tus turnos y compartirlos.</p>
        <Link href="/ingresar?volver=%2F" className={`${boton} w-fit bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`}>Iniciar sesión</Link>
      </section>
    );
  }

  async function compartir(reserva: Reserva) {
    setOcupado(reserva.id);
    setError(null);
    const { data, error: fallo } = await supabase.rpc('crear_enlace_turno', { p_booking_id: reserva.id });
    setOcupado(null);
    const fila = Array.isArray(data) ? data[0] : data;
    if (fallo || !fila?.token) {
      setError('No pudimos crear el enlace para ese turno.');
      return;
    }
    setEnlaces((e) => ({ ...e, [reserva.id]: `${window.location.origin}/t/${fila.token}` }));
  }

  return (
    <section aria-labelledby="mis-reservas" className="flex flex-col gap-4">
      <h2 id="mis-reservas" className="text-2xl font-bold text-texto">Tus reservas</h2>
      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}
      {reservas === null ? (
        <p role="status" className="text-base text-texto-2">Cargando…</p>
      ) : reservas.length === 0 ? (
        <p className="text-base text-texto-2">No tenés turnos próximos.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reservas.map((r) => {
            const zona = r.venues?.cities?.zona_horaria ?? 'America/Argentina/Buenos_Aires';
            const cuando = fechaHora(r.inicia_en, zona);
            const enlace = enlaces[r.id];
            const textoWa = `Mi turno en ${r.venues?.nombre ?? 'Tuki'}: ${cuando}. Seguilo acá: ${enlace ?? ''}`.trim();
            return (
              <li key={r.id} className="flex flex-col gap-3 rounded-sm border border-linea bg-superficie p-5">
                <p className="text-base font-semibold text-texto">{r.venues?.nombre ?? 'Turno'}</p>
                <p className="text-base text-texto">{cuando}</p>
                <p className="text-sm text-texto-2">Código {r.codigo} · {r.estado === 'confirmed' ? 'Confirmado' : 'Pendiente de pago'}</p>
                {enlace ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-texto">Enlace para compartir (vale hasta que termine el turno):</p>
                    <p className="break-all rounded-sm border border-control-borde bg-superficie p-3 text-sm text-texto">{enlace}</p>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(textoWa)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${boton} w-fit bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`}
                    >
                      Enviar por WhatsApp<span className="sr-only"> (se abre en otra pestaña)</span>
                    </a>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => compartir(r)}
                    disabled={ocupado === r.id}
                    className={`${boton} w-fit border border-control-borde text-texto hover:bg-marca-suave active:bg-marca-suave`}
                  >
                    {ocupado === r.id ? 'Creando enlace…' : 'Compartir turno'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@tuki/core/src/backend/cliente';
import { Icono } from '@/components/Icon';
import { CalificarTurno, type ResenaPropia } from '@/components/CalificarTurno';

type Fila = {
  id: string;
  codigo: string;
  inicia_en: string;
  termina_en: string;
  estado: string;
  resources: { nombre: string } | null;
  venues: { nombre: string; cities: { zona_horaria: string } | null } | null;
};

type Estado = 'cargando' | 'sin_sesion' | 'con_sesion';

const ETIQUETA: Record<string, string> = {
  confirmed: 'Confirmado',
  pending_payment: 'Seña pendiente de coordinar',
  completed: 'Completado',
  cancelled: 'Cancelado',
  no_show: 'No asististe',
  hold: 'Pendiente de confirmar',
};

const ESTADOS_ACTIVOS = ['pending_payment', 'confirmed'];
const ESTADOS_TODOS = ['pending_payment', 'confirmed', 'completed', 'cancelled', 'no_show'];
const boton = 'inline-flex min-h-12 items-center justify-center rounded-sm px-5 text-base font-semibold disabled:opacity-60';
const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';

function fechaHora(iso: string, zona: string): string {
  const d = new Date(iso);
  const locale = zona.startsWith('Europe/') ? 'es-ES' : 'es-AR';
  const dia = new Intl.DateTimeFormat(locale, { timeZone: zona, weekday: 'short', day: 'numeric', month: 'short' }).format(d).replace('.', '');
  const hora = new Intl.DateTimeFormat(locale, { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  return `${dia} · ${hora}`;
}

/** Turnos de la persona con sesión (RLS limita la lectura a sus reservas). Sin sesión, busca por código. */
export function MisTurnos() {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>('cargando');
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [ahora, setAhora] = useState(0);
  const [enlaces, setEnlaces] = useState<Record<string, string>>({});
  const [resenas, setResenas] = useState<Record<string, ResenaPropia>>({});
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [codigo, setCodigo] = useState('');
  const [codigoError, setCodigoError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!vivo) return;
      if (!data.session) {
        setEstado('sin_sesion');
        return;
      }
      setEstado('con_sesion');
      setError(null);
      const { data: datos, error: fallo } = await supabase
        .from('bookings')
        .select('id, codigo, inicia_en, termina_en, estado, resources(nombre), venues(nombre, cities(zona_horaria))')
        .in('estado', ESTADOS_TODOS)
        .order('inicia_en', { ascending: false })
        .limit(200);
      if (!vivo) return;
      if (fallo) setError('No pudimos cargar tus turnos. Probá de nuevo.');
      else {
        // Reseñas propias de una vez (RLS también muestra las del local a su equipo: se filtra por la cuenta).
        const { data: rs } = await supabase.from('reviews').select('booking_id, puntaje, comentario').eq('customer_id', data.session.user.id);
        if (!vivo) return;
        setResenas(Object.fromEntries((rs ?? []).map((r) => [r.booking_id, { puntaje: r.puntaje, comentario: r.comentario }])));
        setAhora(Date.now());
        setFilas((datos ?? []) as unknown as Fila[]);
      }
    });
    return () => {
      vivo = false;
    };
  }, [version]);

  if (estado === 'cargando') {
    return <p role="status" className="text-base text-texto-2">Cargando…</p>;
  }

  if (estado === 'sin_sesion') {
    const buscar = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const limpio = codigo.trim().toUpperCase();
      if (!/^[A-Z0-9]{4,12}$/.test(limpio)) {
        setCodigoError('El código tiene letras y números, como el que llegó por WhatsApp.');
        return;
      }
      router.push(`/reserva/${limpio}`);
    };
    return (
      <div className="flex flex-col gap-8">
        <section aria-labelledby="buscar-codigo" className="flex flex-col gap-4 rounded-sm border border-linea bg-superficie p-5 sm:p-6">
          <h2 id="buscar-codigo" className="text-xl font-bold text-texto">Buscá tu turno por código</h2>
          <p className="text-base text-texto-2">El código está en el mensaje de confirmación y en el comprobante.</p>
          <form onSubmit={buscar} noValidate className="flex flex-col gap-3">
            <label htmlFor="codigo-reserva" className="text-sm font-semibold text-texto">Código de reserva</label>
            <input
              id="codigo-reserva"
              name="codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              aria-invalid={codigoError ? true : undefined}
              aria-describedby={codigoError ? 'codigo-error' : undefined}
              className={`${campo} uppercase tracking-[0.08em]`}
            />
            {codigoError ? <p id="codigo-error" role="alert" className="text-sm text-error">{codigoError}</p> : null}
            <button type="submit" className={`${boton} w-fit bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`}>Ver mi turno</button>
          </form>
        </section>
        <section aria-labelledby="ingresar-dni" className="flex flex-col gap-3">
          <h2 id="ingresar-dni" className="text-xl font-bold text-texto">¿Querés verlos todos?</h2>
          <p className="text-base text-texto-2">Ingresá con tu DNI y tus turnos próximos y pasados aparecen acá.</p>
          <Link href="/ingresar?volver=%2Fmis-turnos" className={`${boton} w-fit border border-control-borde text-texto hover:bg-marca-suave`}>Ingresar con mi DNI</Link>
        </section>
      </div>
    );
  }

  async function compartir(f: Fila) {
    setOcupado(f.id);
    setError(null);
    const { data, error: fallo } = await supabase.rpc('crear_enlace_turno', { p_booking_id: f.id });
    setOcupado(null);
    const fila = Array.isArray(data) ? data[0] : data;
    if (fallo || !fila?.token) {
      setError('No pudimos crear el enlace para ese turno.');
      return;
    }
    setEnlaces((e) => ({ ...e, [f.id]: `${window.location.origin}/t/${fila.token}` }));
  }

  if (error && filas === null) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="text-base text-error">{error}</p>
        <button type="button" onClick={() => { setFilas(null); setVersion((v) => v + 1); }} className={`${boton} border border-control-borde text-texto`}>Reintentar</button>
      </div>
    );
  }
  if (filas === null) return <p role="status" className="text-base text-texto-2">Cargando tus turnos…</p>;

  const proximos = filas.filter((f) => ESTADOS_ACTIVOS.includes(f.estado) && new Date(f.termina_en).getTime() > ahora).reverse();
  const pasados = filas.filter((f) => !proximos.includes(f));

  const tarjeta = (f: Fila, puedeCompartir: boolean) => {
    const zona = f.venues?.cities?.zona_horaria ?? 'America/Argentina/Buenos_Aires';
    const enlace = enlaces[f.id];
    const textoWa = `Mi turno en ${f.venues?.nombre ?? 'Tuki'}: ${fechaHora(f.inicia_en, zona)}. Seguilo acá: ${enlace ?? ''}`.trim();
    return (
      <li key={f.id} className="flex flex-col gap-3 rounded-sm border border-linea bg-superficie p-5">
        <div className="flex flex-col gap-1">
          <p className="text-lg font-bold text-texto">{f.venues?.nombre ?? 'Turno'}</p>
          <p className="text-base text-texto">{f.resources?.nombre ?? 'Cancha'} · <span className="tabular-nums">{fechaHora(f.inicia_en, zona)}</span></p>
          <p className="text-sm text-texto-2">
            <span className="font-semibold text-texto">{ETIQUETA[f.estado] ?? f.estado}</span> · Código <span className="tabular-nums">{f.codigo}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/reserva/${f.codigo}`} className={`${boton} bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80`}>
            Ver comprobante<span className="sr-only"> del turno en {f.venues?.nombre ?? 'el local'}</span>
          </Link>
          {puedeCompartir && f.estado === 'confirmed' && !enlace ? (
            <button type="button" onClick={() => compartir(f)} disabled={ocupado === f.id} className={`${boton} border border-control-borde text-texto hover:bg-marca-suave`}>
              {ocupado === f.id ? 'Creando enlace…' : 'Compartir turno'}
            </button>
          ) : null}
        </div>
        {f.estado === 'completed' ? (
          <CalificarTurno
            estado={f.estado}
            bookingId={f.id}
            nombreLocal={f.venues?.nombre ?? 'el local'}
            resena={resenas[f.id] ?? null}
            onCalificada={(r) => setResenas((a) => ({ ...a, [f.id]: r }))}
          />
        ) : null}
        {enlace ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-texto">Enlace para compartir (vale hasta que termine el turno):</p>
            <p className="break-all rounded-sm border border-control-borde bg-superficie p-3 text-sm text-texto">{enlace}</p>
            <a href={`https://wa.me/?text=${encodeURIComponent(textoWa)}`} target="_blank" rel="noopener noreferrer" className={`${boton} w-fit bg-marca text-sobre-marca hover:bg-marca/90`}>
              Enviar por WhatsApp<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-10">
      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}

      <section aria-labelledby="proximos" className="flex flex-col gap-4">
        <h2 id="proximos" className="text-2xl font-bold text-texto">Próximos</h2>
        {proximos.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-sm border border-linea p-5">
            <p className="text-base text-texto-2">No tenés turnos próximos.</p>
            <Link href="/reservar" className={`${boton} bg-marca text-sobre-marca hover:bg-marca/90`}>Reservar una cancha</Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">{proximos.map((f) => tarjeta(f, true))}</ul>
        )}
      </section>

      <section aria-labelledby="pasados" className="flex flex-col gap-4">
        <h2 id="pasados" className="text-2xl font-bold text-texto">Pasados</h2>
        {pasados.length === 0 ? (
          <p className="text-base text-texto-2">Todavía no tenés turnos pasados.</p>
        ) : (
          <ul className="flex flex-col gap-3">{pasados.map((f) => tarjeta(f, false))}</ul>
        )}
      </section>

      <p className="flex items-start gap-2 text-sm text-texto-2">
        <Icono nombre="ok" className="mt-0.5 size-4 shrink-0" />
        Solo aparecen los turnos reservados con tu cuenta. Si reservaste sin ingresar, buscalo por código.
      </p>
    </div>
  );
}

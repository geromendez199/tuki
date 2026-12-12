'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { supabase } from '@tuki/core/src/backend/cliente';
import { agregarMiembro, cambiarRolMiembro, listarEquipo, quitarMiembro } from '@/lib/api/panel';
import { clasificarDocumento, normalizarDocumento } from '@tuki/core/src/domain/documento';
import { ErrorPanel, type MiembroEquipo } from '@/types/panel';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA } from './datos';

type Rol = 'owner' | 'staff';
type Pendiente = { userId: string; accion: 'quitar' | 'rol' };

const TITULO = 'text-2xl font-bold text-texto';
const SECCION = 'flex flex-col gap-4 rounded-sm border border-linea bg-superficie p-5';
const ROL_TEXTO: Record<Rol, string> = { owner: 'Titular', staff: 'Encargado' };
// Ventana para confirmar con un segundo toque. Pasado el tiempo, la primera pulsación vence.
const VENTANA_CONFIRMACION_MS = 4000;

/**
 * Equipo del local, sólo para el titular. Lista las personas con acceso (nombre y DNI/NIE),
 * agrega por DNI/NIE, cambia el rol y quita el acceso. Quitar o cambiar un rol pide un segundo toque.
 */
export function EquipoLocal({ venueId }: { venueId: string }) {
  const [miembros, setMiembros] = useState<MiembroEquipo[] | null>(null);
  const [yo, setYo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [estado, setEstado] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [dni, setDni] = useState('');
  const [rolNuevo, setRolNuevo] = useState<Rol>('staff');
  const [errorDni, setErrorDni] = useState<string | null>(null);
  const ventana = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cargar = useCallback(async () => {
    try {
      setMiembros(await listarEquipo(venueId));
      setError(null);
    } catch (e) {
      setError(e instanceof ErrorPanel ? e.message : 'No pudimos cargar el equipo. Probá de nuevo.');
    }
  }, [venueId]);

  useEffect(() => {
    let vivo = true;
    supabase.auth.getUser().then(({ data }) => {
      if (vivo) setYo(data.user?.id ?? null);
    });
    listarEquipo(venueId)
      .then((lista) => {
        if (vivo) setMiembros(lista);
      })
      .catch((e: unknown) => {
        if (vivo) setError(e instanceof ErrorPanel ? e.message : 'No pudimos cargar el equipo. Probá de nuevo.');
      });
    return () => {
      vivo = false;
      if (ventana.current) clearTimeout(ventana.current);
    };
  }, [venueId]);

  function tocar(userId: string, accion: Pendiente['accion'], ejecutar: () => Promise<void>) {
    const ya = pendiente?.userId === userId && pendiente.accion === accion;
    if (!ya) {
      setPendiente({ userId, accion });
      setEstado(null);
      if (ventana.current) clearTimeout(ventana.current);
      ventana.current = setTimeout(() => setPendiente(null), VENTANA_CONFIRMACION_MS);
      return;
    }
    if (ventana.current) clearTimeout(ventana.current);
    setPendiente(null);
    setOcupado(true);
    setError(null);
    ejecutar()
      .then(() => cargar())
      .catch((e: unknown) => setError(e instanceof ErrorPanel ? e.message : 'No pudimos guardar el cambio. Probá de nuevo.'))
      .finally(() => setOcupado(false));
  }

  async function invitar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const valido = clasificarDocumento(normalizarDocumento(dni))?.valor ?? null;
    if (!valido) {
      setErrorDni('Escribí un DNI argentino (7 u 8 números), un DNI español o un NIE válido.');
      return;
    }
    setErrorDni(null);
    setError(null);
    setOcupado(true);
    try {
      await agregarMiembro(venueId, valido, rolNuevo);
      setDni('');
      setEstado(`Acceso agregado como ${ROL_TEXTO[rolNuevo].toLowerCase()}.`);
      await cargar();
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos agregar a esa persona. Probá de nuevo.');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section aria-labelledby="equipo-titulo" className="flex flex-col gap-6" aria-busy={ocupado}>
      <h2 id="equipo-titulo" className={TITULO}>Equipo</h2>

      <div className={SECCION}>
        <p className="text-base text-texto">Personas con acceso a este local</p>
        {error && !miembros ? (
          <p role="alert" className="text-sm text-error">{error}</p>
        ) : miembros === null ? (
          <p role="status" className="text-sm text-texto-2">Cargando equipo…</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linea">
            {miembros.map((m) => {
              const esYo = m.userId === yo;
              const confirmaRol = pendiente?.userId === m.userId && pendiente.accion === 'rol';
              const confirmaQuitar = pendiente?.userId === m.userId && pendiente.accion === 'quitar';
              const proximoRol: Rol = m.rol === 'owner' ? 'staff' : 'owner';
              return (
                <li key={m.userId} className="flex flex-col gap-3 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-base font-semibold text-texto">
                      {`${m.nombre} ${m.apellido}`.trim() || 'Sin nombre'}
                      {esYo ? <span className="font-normal text-texto-2"> · vos</span> : null}
                    </p>
                    <p className="text-sm text-texto-2">{ROL_TEXTO[m.rol]}</p>
                  </div>
                  <p className="text-sm text-texto-2 tabular-nums">DNI o NIE {m.dni}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => tocar(m.userId, 'rol', () => cambiarRolMiembro(venueId, m.userId, proximoRol))}
                      className={BOTON_SECUNDARIO}
                    >
                      {confirmaRol
                        ? `Tocá otra vez para pasar a ${ROL_TEXTO[proximoRol].toLowerCase()}`
                        : m.rol === 'owner'
                          ? 'Pasar a encargado'
                          : 'Hacer titular'}
                      <span className="sr-only"> de {m.nombre}</span>
                    </button>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => tocar(m.userId, 'quitar', () => quitarMiembro(venueId, m.userId))}
                      className="inline-flex min-h-12 items-center rounded-sm border border-error px-4 text-base font-medium text-error transition-colors duration-150 disabled:opacity-50"
                    >
                      {confirmaQuitar ? 'Tocá otra vez para quitar el acceso' : 'Quitar acceso'}
                      <span className="sr-only"> de {m.nombre}</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {error && miembros ? <p role="alert" className="text-sm text-error">{error}</p> : null}
        {estado ? <p role="status" className="text-sm text-texto">{estado}</p> : null}
      </div>

      <form onSubmit={invitar} aria-labelledby="equipo-invitar" className={SECCION} noValidate>
        <h3 id="equipo-invitar" className="text-base font-semibold text-texto">Sumar a una persona</h3>
        <p className="text-sm text-texto-2">
          La persona tiene que tener cuenta en Tuki. Buscamos su cuenta por DNI o NIE.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="equipo-dni" className={ETIQUETA}>DNI o NIE</label>
            <input
              id="equipo-dni"
              value={dni}
              onChange={(e) => setDni(e.target.value)}
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={12}
              placeholder="Ej.: 30123456 o X1234567L"
              aria-invalid={errorDni ? true : undefined}
              aria-describedby={errorDni ? 'equipo-dni-error' : undefined}
              className={CAMPO}
            />
            {errorDni ? <p id="equipo-dni-error" role="alert" className="text-sm text-error">{errorDni}</p> : null}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="equipo-rol" className={ETIQUETA}>Rol</label>
            <select id="equipo-rol" value={rolNuevo} onChange={(e) => setRolNuevo(e.target.value as Rol)} className={CAMPO}>
              <option value="staff">Encargado</option>
              <option value="owner">Titular</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={ocupado} className={BOTON_PRIMARIO}>
            {ocupado ? 'Guardando…' : 'Agregar al equipo'}
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-3 text-sm text-texto-2">
        <p><span className="font-semibold text-texto">Titular:</span> administra el local completo: datos, canchas, precios, horarios, extras, cobros y equipo.</p>
        <p><span className="font-semibold text-texto">Encargado:</span> maneja la agenda, los turnos, los bloqueos y la caja. No cambia precios, horarios ni el equipo.</p>
      </div>
    </section>
  );
}

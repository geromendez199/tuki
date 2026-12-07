'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, CAMPO, ETIQUETA } from '@/components/panel/datos';
import { useConsulta } from '@/components/panel/useConsulta';
import { comisionesVigentes, guardarComision, guardarPlan, mensajeAdmin, planes } from '@/lib/api/admin';
import { Aviso, BOTON_ACCION, Cargando, ErrorCarga, SECCION, TITULO_SECCION, Vacio, fechaCorta } from './comun';

type Plan = { id: string; codigo: string; nombre: string; precio_mensual_centavos: number; max_recursos: number; activo: boolean };
type Mensaje = { tipo: 'ok' | 'error'; texto: string } | null;

export function PlanesComisiones() {
  const [version, setVersion] = useState(0);
  const consulta = useConsulta(
    async () => ({ planes: await planes(), comisiones: await comisionesVigentes() }),
    String(version),
  );
  const [editando, setEditando] = useState<string | null>(null);

  if (consulta.cargando) return <Cargando texto="Cargando planes…" />;
  if (consulta.error || !consulta.datos) {
    return <ErrorCarga mensaje={consulta.error ?? 'No pudimos cargar los planes.'} onReintentar={() => setVersion((v) => v + 1)} />;
  }

  const { planes: lista, comisiones } = consulta.datos;
  // Comisión vigente por plan: la más reciente (la consulta viene ordenada por vigente_desde descendente).
  const vigentePorPlan = new Map<string, { porcentaje: number; vigente_desde: string }>();
  for (const c of comisiones) {
    if (!vigentePorPlan.has(c.plan_id)) vigentePorPlan.set(c.plan_id, { porcentaje: c.porcentaje, vigente_desde: c.vigente_desde });
  }

  return (
    <div className={SECCION}>
      <h2 className={TITULO_SECCION}>Planes y comisiones</h2>

      <section aria-labelledby="planes-titulo" className="flex flex-col gap-3">
        <h3 id="planes-titulo" className="text-base font-semibold text-texto">Planes</h3>
        {lista.length === 0 ? <Vacio>No hay planes cargados.</Vacio> : null}
        <ul className="flex flex-col divide-y divide-linea border-y border-linea">
          {lista.map((p) => (
            <li key={p.id} className="py-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-base text-texto">
                  {p.nombre} <span className="text-sm text-texto-2">· {p.codigo} · hasta {p.max_recursos} canchas · {p.activo ? 'Activo' : 'Inactivo'}</span>
                </span>
                <button type="button" aria-expanded={editando === p.id} onClick={() => setEditando(editando === p.id ? null : p.id)} className={BOTON_ACCION}>
                  {editando === p.id ? 'Cerrar' : 'Editar'}
                </button>
              </div>
              {editando === p.id ? (
                <FormularioPlan
                  key={p.id}
                  plan={p}
                  onGuardado={() => {
                    setEditando(null);
                    setVersion((v) => v + 1);
                  }}
                />
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="comisiones-titulo" className="flex flex-col gap-3">
        <h3 id="comisiones-titulo" className="text-base font-semibold text-texto">Comisiones vigentes</h3>
        <p className="text-sm text-texto-2">Cada cambio crea una comisión nueva; la última queda vigente.</p>
        {lista.length === 0 ? <Vacio>Primero cargá un plan para poder definir su comisión.</Vacio> : null}
        {lista.length === 0 ? null : (
          <ul className="flex flex-col divide-y divide-linea border-y border-linea">
            {lista.map((p) => {
              const v = vigentePorPlan.get(p.id);
              return (
                <li key={p.id} className="py-3">
                  <FormularioComision
                    key={`${p.id}-${v?.vigente_desde ?? 'ninguna'}`}
                    plan={p}
                    actual={v ? `${v.porcentaje}% desde ${fechaCorta(v.vigente_desde)}` : 'Sin comisión cargada'}
                    onGuardado={() => setVersion((n) => n + 1)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function FormularioPlan({ plan, onGuardado }: { plan: Plan; onGuardado: () => void }) {
  const [nombre, setNombre] = useState(plan.nombre);
  const [precio, setPrecio] = useState(String(plan.precio_mensual_centavos));
  const [maxRecursos, setMaxRecursos] = useState(String(plan.max_recursos));
  const [activo, setActivo] = useState(plan.activo);
  const [aviso, setAviso] = useState<Mensaje>(null);
  const [enviando, setEnviando] = useState(false);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const precioNumero = Number(precio);
    const maxNumero = Number(maxRecursos);
    if (nombre.trim().length < 2) return setAviso({ tipo: 'error', texto: 'El nombre tiene que tener al menos 2 caracteres.' });
    if (!Number.isInteger(precioNumero) || precioNumero < 0) return setAviso({ tipo: 'error', texto: 'El precio va en centavos, como número entero mayor o igual a 0.' });
    if (!Number.isInteger(maxNumero) || maxNumero < 1 || maxNumero > 100) return setAviso({ tipo: 'error', texto: 'Las canchas máximas van de 1 a 100.' });
    setEnviando(true);
    setAviso(null);
    try {
      await guardarPlan({ codigo: plan.codigo, nombre: nombre.trim(), precioCentavos: precioNumero, maxRecursos: maxNumero, activo });
      onGuardado();
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} aria-label={`Editar plan ${plan.nombre}`} className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="flex flex-col gap-2">
        <label htmlFor={`plan-nombre-${plan.id}`} className={ETIQUETA}>Nombre</label>
        <input id={`plan-nombre-${plan.id}`} value={nombre} onChange={(e) => setNombre(e.target.value)} className={CAMPO} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`plan-precio-${plan.id}`} className={ETIQUETA}>Precio mensual en centavos</label>
        <input id={`plan-precio-${plan.id}`} inputMode="numeric" value={precio} onChange={(e) => setPrecio(e.target.value)} className={CAMPO} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`plan-max-${plan.id}`} className={ETIQUETA}>Canchas máximas</label>
        <input id={`plan-max-${plan.id}`} inputMode="numeric" value={maxRecursos} onChange={(e) => setMaxRecursos(e.target.value)} className={CAMPO} />
      </div>
      <label className="flex min-h-12 items-center gap-3 text-base text-texto sm:col-span-3">
        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} className="size-5 accent-marca" />
        Plan activo (se puede contratar)
      </label>
      {aviso ? <div className="sm:col-span-3"><Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso></div> : null}
      <div className="sm:col-span-3">
        <button type="submit" disabled={enviando} className={BOTON_PRIMARIO}>Guardar plan</button>
      </div>
    </form>
  );
}

function FormularioComision({ plan, actual, onGuardado }: { plan: Plan; actual: string; onGuardado: () => void }) {
  const [porcentaje, setPorcentaje] = useState('');
  const [aviso, setAviso] = useState<Mensaje>(null);
  const [enviando, setEnviando] = useState(false);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(porcentaje);
    if (porcentaje.trim() === '' || !Number.isInteger(n) || n < 0 || n > 100) {
      return setAviso({ tipo: 'error', texto: 'La comisión tiene que ser un número entero de 0 a 100.' });
    }
    setEnviando(true);
    setAviso(null);
    try {
      await guardarComision(plan.codigo, n);
      setPorcentaje('');
      setAviso({ tipo: 'ok', texto: 'Comisión guardada.' });
      onGuardado();
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeAdmin(err) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} aria-label={`Comisión de ${plan.nombre}`} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-base text-texto">{plan.nombre}</span>
        <span className="text-sm text-texto-2">Vigente: {actual}</span>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-2 sm:w-48">
          <label htmlFor={`comision-${plan.id}`} className={ETIQUETA}>Nueva comisión (%)</label>
          <input id={`comision-${plan.id}`} inputMode="numeric" value={porcentaje} onChange={(e) => setPorcentaje(e.target.value)} className={CAMPO} />
        </div>
        <button type="submit" disabled={enviando} className={BOTON_ACCION}>Guardar comisión</button>
      </div>
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
    </form>
  );
}

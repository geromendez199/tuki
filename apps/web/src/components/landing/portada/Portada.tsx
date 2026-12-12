import Link from 'next/link';
import { Icono } from '@/components/Icon';
import { PlanoCancha, viewBoxCancha, LineasCancha, type DeporteCancha } from '@/components/cartel/PlanoCancha';
import { BuscadorPortada } from '../BuscadorPortada';
import { Comprobante } from './Comprobante';
import { Franja } from './Franja';
import { Panorama } from './Panorama';
import { BotonEnlace } from '@/components/cartel/Boton';
import { Pelota } from '@/components/cartel/Pelota';
import { Paleta, Sello } from './Piezas';
import { Planilla } from './Planilla';
import { Wordmark } from './Wordmark';
import { MotorPortada } from './MotorPortada';
import './portada.css';

// Portada "cartel de club" (excepción de diseño acotada a /, ver docs/DISENO.md). Todo el contenido es HTML del
// servidor y funciona sin JavaScript; el movimiento es mejora progresiva que monta MotorPortada.

const DEPORTES_BUSCADOR = [
  { slug: 'futbol-5', texto: 'Fútbol 5' },
  { slug: 'futbol-7', texto: 'Fútbol 7' },
  { slug: 'padel', texto: 'Pádel' },
  { slug: 'tenis', texto: 'Tenis' },
];

const PASOS = [
  { dato: '21:00', titulo: 'Elegís el horario', texto: 'Ves cada cancha por franja, libre u ocupada, con el precio a la vista.', tono: 'marino' },
  { dato: '7 min', titulo: 'El turno queda tuyo', texto: 'Al elegirlo, el horario se bloquea 7 minutos para que completes tus datos. Si se acaba el tiempo, vuelve a estar libre.', tono: 'papel' },
  { dato: '60 min', titulo: 'La seña, si el local la pide', texto: 'Se paga por transferencia o en efectivo, directo al local. Tu turno espera 60 minutos; si no se registra, se libera.', tono: 'amarillo' },
  { dato: 'Código', titulo: 'Tu comprobante', texto: 'Confirmás con tu WhatsApp y recibís un código. Con él consultás, cancelás o reprogramás tu turno.', tono: 'noche' },
] as const;

const TARJETAS: Array<{ deporte: DeporteCancha | null; nombre: string; texto: string; slug: string; tono: string }> = [
  { deporte: 'futbol5', nombre: 'Fútbol 5', texto: 'Canchas de 40 × 20 para partidos de cinco.', slug: 'futbol-5', tono: 'papel' },
  { deporte: 'futbol7', nombre: 'Fútbol 7', texto: 'Canchas más grandes para partidos de siete.', slug: 'futbol-7', tono: 'amarillo' },
  { deporte: 'padel', nombre: 'Pádel', texto: 'Canchas de 20 × 10 para jugar de a dos o de a cuatro.', slug: 'padel', tono: 'marino-claro' },
  { deporte: 'tenis', nombre: 'Tenis', texto: 'Canchas de polvo de ladrillo, cemento o sintético.', slug: 'tenis', tono: 'blanco' },
  { deporte: null, nombre: 'Servicios por horario', texto: 'Otros servicios que se reservan por franja horaria.', slug: 'servicio-por-horario', tono: 'papel' },
];

// Lo que hace el panel hoy (verificado en /panel). Rotaciones fijas: no cambian entre servidor y cliente.
const FICHAS = [
  { icono: 'agenda', titulo: 'Agenda del día', texto: 'Los turnos de hoy por cancha, con asistencia y no-show.', giro: -4 },
  { icono: 'pagoLocal', titulo: 'Seña registrada a mano', texto: 'Anotás la transferencia o el efectivo y el turno se confirma.', giro: 3 },
  { icono: 'caja', titulo: 'Caja del día', texto: 'Cada cobro por medio de pago, con el total y la exportación.', giro: -2 },
  { icono: 'candado', titulo: 'Bloqueos de horario', texto: 'Cerrás una cancha por mantenimiento o por un evento.', giro: 5 },
  { icono: 'calendario', titulo: 'Turnos fijos', texto: 'El mismo día y hora cada semana, sin cargarlo de nuevo.', giro: -5 },
  { icono: 'equipo', titulo: 'Clientes y no-shows', texto: 'Quién reservó, cuántas veces y si se presentó.', giro: 2 },
  { icono: 'torneo', titulo: 'Torneos', texto: 'Armás el torneo, abrís la inscripción y confirmás equipos.', giro: -3 },
] as const;

const FRANJA_A = ['Fútbol 5', 'Fútbol 7', 'Pádel', 'Tenis', 'Libre'];
const FRANJA_B = ['Ocupado', 'Seña', 'Código', 'Turno fijo', 'Cancha techada'];
const FRANJA_CIERRE = ['Canchas libres', 'Precio a la vista', 'Seña al local', 'Código para cancelar'];

function Apertura() {
  return (
    <div className="lp-apertura" data-apertura="" aria-hidden="true">
      <div className="lp-apertura__centro">
        <div className="lp-apertura__cancha">
          <svg viewBox={viewBoxCancha('padel')} data-apertura-cancha="">
            <LineasCancha deporte="padel" linea="var(--lp-amarillo)" grosor={0.26} />
          </svg>
          <Pelota className="lp-apertura__pelota" />
        </div>
        <p className="lp-apertura__leyenda" data-leyenda="">Marcando la cancha…</p>
      </div>
      <svg className="lp-apertura__onda" viewBox="0 0 1440 160" preserveAspectRatio="none">
        <path data-onda="" d="M0 0H1440V40C1080 40 1080 40 720 40C360 40 360 40 0 40Z" fill="var(--lp-marino)" />
      </svg>
    </div>
  );
}

function Hero({ ciudad }: { ciudad: string }) {
  return (
    <section id="inicio" className="lp-sec lp-hero" data-tono="marino" aria-labelledby="lp-h1">
      <div className="lp-marco" aria-hidden="true">
        <span className="lp-marco__linea lp-marco__linea--izq" />
        <span className="lp-marco__linea lp-marco__linea--der" />
        <span className="lp-marco__texto lp-marco__texto--izq">Fútbol 5 · Pádel · Tenis</span>
        <span className="lp-marco__texto lp-marco__texto--der">{ciudad}</span>
      </div>
      <canvas className="lp-pelotas lp-pelotas--fondo" data-capa="0" aria-hidden="true" />

      <div className="lp-hero__texto">
        <h1 id="lp-h1" className="lp-h1">Canchas de fútbol 5, pádel y tenis</h1>
        <p className="lp-apoyo">Mirá qué horario está libre, cuánto cuesta y qué falta para confirmar.</p>
      </div>

      <canvas className="lp-pelotas lp-pelotas--medio" data-capa="1" aria-hidden="true" />
      <div className="lp-hero__escena" aria-hidden="true">
        <div className="lp-hero__palabra" data-hero="palabra">
          <Wordmark className="lp-wordmark" />
        </div>
        <div className="lp-hero__plano" data-hero="plano" data-vel="-0.06" data-giro="-3">
          <PlanoCancha deporte="padel" linea="var(--lp-marino)" relleno="var(--lp-marino-claro)" className="lp-hero__cancha" />
        </div>
        <div className="lp-hero__objeto lp-hero__pelota" data-hero="pelota" data-arrastrable="" data-vel="0.08" data-giro="4">
          <Pelota />
        </div>
        <div className="lp-hero__objeto lp-hero__paleta" data-hero="paleta" data-arrastrable="" data-espejo="" data-vel="0.05" data-giro="-4">
          <Paleta />
        </div>
        <p className="lp-hero__etiqueta" data-hero="etiqueta" data-vel="-0.03" data-giro="2">Horarios libres, con el precio a la vista</p>
        <Sello className="lp-hero__sello" />
      </div>

      <div className="lp-hero__acciones" id="buscar">
        <BuscadorPortada deportes={DEPORTES_BUSCADOR} variante="cartel" />
        <p className="lp-hero__registrar">
          ¿Tenés un local?{' '}
          <Link href="/registrar-local" className="lp-enlace">Registrar mi cancha</Link>
        </p>
      </div>
      <canvas className="lp-pelotas lp-pelotas--frente" data-capa="2" aria-hidden="true" />
    </section>
  );
}

function Pasos() {
  return (
    <section id="como-reservas" className="lp-sec lp-pasos" aria-labelledby="lp-pasos-titulo" data-pasos="">
      <div className="lp-pasos__pin" data-pasos-pin="">
        <h2 id="lp-pasos-titulo" className="lp-pasos__titulo">Un turno, paso a paso</h2>
        <ol className="lp-pasos__lista">
          {PASOS.map((p, i) => (
            <li key={p.dato} id={`paso-${i + 1}`} className="lp-paso" data-tono={p.tono} data-paso={i}>
              <div className="lp-paso__texto">
                <p className="lp-gigante lp-paso__dato" aria-hidden="true">{p.dato}</p>
                <h3 className="lp-paso__h3">
                  <span className="sr-only">Paso {i + 1}: </span>
                  {p.titulo}
                </h3>
                <p className="lp-paso__p">{p.texto}</p>
              </div>
              <div className="lp-paso__planillas">
                {i === 3 ? (
                  <>
                    <Planilla id={`p${i}a`} deporte="padel" elegida={[1, 3]} className="lp-planilla--atras" />
                    <Comprobante className="lp-comprobante--mini" />
                  </>
                ) : (
                  <>
                    <Planilla id={`p${i}a`} deporte={i === 1 ? 'futbol' : 'padel'} className="lp-planilla--atras" />
                    <Planilla id={`p${i}b`} deporte={i === 1 ? 'padel' : 'futbol'} elegida={i === 0 ? undefined : i === 1 ? [1, 3] : [2, 2]} cuenta={i === 1} className="lp-planilla--frente" />
                  </>
                )}
              </div>
            </li>
          ))}
        </ol>
        <nav className="lp-pasos__nav" aria-label="Pasos">
          {PASOS.map((p, i) => (
            <a key={p.dato} href={`#paso-${i + 1}`} className="lp-pildora" data-ir-paso={i} aria-current={i === 0 ? 'step' : undefined}>
              <span className="tabular-nums">{i + 1}</span> {p.titulo}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}

const ETIQUETAS_PANORAMA = [
  { slug: 'futbol-5', texto: 'Fútbol 5', x: 16.7 },
  { slug: 'padel', texto: 'Pádel', x: 50 },
  { slug: 'tenis', texto: 'Tenis', x: 83.3 },
];

function SeccionPanorama() {
  return (
    <section id="hoy" className="lp-sec lp-panorama" data-tono="noche" aria-labelledby="lp-panorama-titulo" data-panorama="">
      <div className="lp-panorama__pin" data-panorama-pin="">
        <div className="lp-panorama__pista" data-panorama-pista="" data-lenis-prevent-horizontal="">
          <div className="lp-panorama__lienzo" data-panorama-lienzo="">
            <Panorama className="lp-panorama__svg" />
            {ETIQUETAS_PANORAMA.map((e) => (
              <Link key={e.slug} href={`/reservar?categoria=${e.slug}`} className="lp-panorama__etiqueta" style={{ left: `${e.x}%` }} data-etiqueta="">
                <strong>{e.texto}</strong> · Ver horarios libres
              </Link>
            ))}
          </div>
        </div>
        <div className="lp-panorama__velo" aria-hidden="true" />
        <div className="lp-panorama__texto">
          <h2 id="lp-panorama-titulo" className="lp-gigante lp-gigante--amarillo" data-fit="0.9">¡HOY SE JUEGA!</h2>
          <p className="lp-panorama__leyenda">Fútbol 5, fútbol 7, pádel y tenis. Elegí el deporte y mirá qué hay libre.</p>
        </div>
      </div>
      <ul className="lp-panorama__lista">
        {ETIQUETAS_PANORAMA.map((e) => (
          <li key={e.slug}>
            <Link href={`/reservar?categoria=${e.slug}`} className="lp-panorama__etiqueta lp-panorama__etiqueta--lista">
              <strong>{e.texto}</strong> · Ver horarios libres
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Deportes() {
  return (
    <section id="canchas" className="lp-sec lp-deportes" data-tono="marino" aria-labelledby="lp-deportes-titulo" data-deportes="">
      <svg className="lp-deportes__arco" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 120C360 20 1080 20 1440 120Z" fill="var(--lp-marino)" />
      </svg>
      <div className="lp-deportes__pin" data-deportes-pin="">
        <p className="lp-gigante lp-gigante--amarillo lp-deportes__palabra" aria-hidden="true" data-fit="0.94">CANCHAS</p>
        <h2 id="lp-deportes-titulo" className="lp-deportes__titulo">Elegí el deporte</h2>
        <ul className="lp-deportes__pista" data-deportes-pista="">
          {TARJETAS.map((t, i) => (
            <li key={t.slug} className={`lp-tarjeta lp-tarjeta--${t.tono}`} style={{ ['--giro' as string]: `${[-3, 2, -2, 3, -1][i]}deg` }}>
              <div className="lp-tarjeta__plano">
                {t.deporte ? (
                  <PlanoCancha deporte={t.deporte} linea="var(--lp-marino)" relleno="none" grosor={t.deporte === 'futbol7' ? 0.6 : t.deporte === 'futbol5' ? 0.5 : 0.18} />
                ) : (
                  <Icono nombre="horario" className="size-16" />
                )}
              </div>
              <h3 className="lp-tarjeta__nombre">{t.nombre}</h3>
              <p className="lp-tarjeta__texto">{t.texto}</p>
              <Link href={`/reservar?categoria=${t.slug}`} className="lp-tarjeta__enlace">
                Ver horarios libres<span className="sr-only"> de {t.nombre}</span>
              </Link>
            </li>
          ))}
        </ul>
        <BotonEnlace href="/reservar" variante="acento" sombra className="lp-deportes__todas">Ver todas las canchas</BotonEnlace>
      </div>
    </section>
  );
}

function ParaLocales() {
  return (
    <section id="para-locales" className="lp-sec lp-locales" data-tono="amarillo" aria-labelledby="lp-locales-titulo" data-pizarra="">
      <div className="lp-locales__cabeza">
        <h2 id="lp-locales-titulo" className="lp-locales__titulo">Tu agenda, tu caja y tus clientes</h2>
        <p className="lp-locales__p">Cargás tus canchas, precios y horarios. Lo demás lo llevás desde el panel.</p>
      </div>
      <ul className="lp-pizarra" data-pizarra-area="">
        {FICHAS.map((f) => (
          <li key={f.titulo} className="lp-ficha" style={{ ['--giro' as string]: `${f.giro}deg` }} data-ficha="">
            <span className="lp-ficha__chincheta" aria-hidden="true" />
            <Icono nombre={f.icono} className="size-6" />
            <h3 className="lp-ficha__titulo">{f.titulo}</h3>
            <p className="lp-ficha__texto">{f.texto}</p>
          </li>
        ))}
      </ul>
      <BotonEnlace href="/registrar-local" variante="primario" sombra className="lp-locales__cta">Registrar mi cancha</BotonEnlace>
    </section>
  );
}

function Cierre() {
  return (
    <section className="lp-sec lp-cierre" data-tono="marino" aria-labelledby="lp-cierre-titulo" data-cierre="">
      <Franja palabras={FRANJA_CIERRE} tono="noche" sentido={1} className="lp-cierre__franja" />
      <div className="lp-cierre__cuerpo">
        <div className="lp-cierre__plano" aria-hidden="true" data-cierre-plano="">
          <PlanoCancha deporte="padel" linea="var(--lp-marino)" relleno="var(--lp-marino-claro)" />
        </div>
        <div className="lp-cierre__derecha">
          <h2 id="lp-cierre-titulo" className="lp-cierre__titulo">Tu próximo turno empieza acá</h2>
          <div data-cierre-comprobante="">
            <Comprobante />
          </div>
          <div className="lp-cierre__acciones">
            <BotonEnlace href="#buscar" variante="acento" sombra>Buscar una cancha</BotonEnlace>
            <BotonEnlace href="/registrar-local" variante="inverso" sombra>Registrar mi cancha</BotonEnlace>
          </div>
          <p className="lp-cierre__nota">Las planillas y el comprobante de esta página son ejemplos con datos ficticios.</p>
        </div>
      </div>
      <div className="lp-cierre__palabra" aria-hidden="true" data-cierre-palabra="">
        <Wordmark className="lp-wordmark" />
      </div>
    </section>
  );
}

export function Portada({ ciudad, conApertura }: { ciudad: string; conApertura: boolean }) {
  return (
    <div className="lp" data-portada="">
      {conApertura ? (
        <>
          <Apertura />
          <noscript>
            <style>{'.lp-apertura{display:none}'}</style>
          </noscript>
        </>
      ) : null}
      <Hero ciudad={ciudad} />
      <div className="lp-cruce" aria-hidden="true">
        <Franja palabras={[...FRANJA_A, ...FRANJA_B]} tono="noche" sentido={-1} className="lp-cruce__a" />
        <Franja palabras={[...FRANJA_B, ...FRANJA_A]} tono="amarillo" sentido={1} className="lp-cruce__b" />
      </div>
      <Pasos />
      <SeccionPanorama />
      <Deportes />
      <ParaLocales />
      <Cierre />
      <MotorPortada conApertura={conApertura} />
    </div>
  );
}

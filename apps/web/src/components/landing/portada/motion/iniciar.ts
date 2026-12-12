// Orquestador del movimiento de la portada. Se carga con import() dinámico solo en /, así GSAP y Lenis no
// entran en el JavaScript de las demás pantallas. Todo corre dentro de gsap.context() y la limpieza revierte
// estilos, ScrollTriggers y escuchas: es segura con el doble montaje de React Strict Mode.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { iniciarApertura } from './apertura';
import { iniciarCierre } from './cierre';
import { iniciarDeportes } from './deportes';
import { iniciarFit } from './fit';
import { iniciarFranjas } from './franjas';
import { entradaHero, iniciarHero } from './hero';
import { iniciarPanorama } from './panorama';
import { iniciarPasos } from './pasos';
import { iniciarPelotas } from './pelotas';
import { iniciarPizarra } from './pizarra';
import { crearSmooth } from './smooth';
import type { Contexto, Limpieza } from './tipos';

const CONSULTA_ESCRITORIO = '(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

type Rueda = (d: { deltaY: number; event: Event }) => boolean;

export function iniciarPortada(raiz: HTMLElement, { conApertura }: { conApertura: boolean }): Limpieza {
  gsap.registerPlugin(ScrollTrigger);
  const limpiezas: Limpieza[] = [];
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Las palabras gigantes se ajustan al ancho siempre: no es movimiento.
  limpiezas.push(iniciarFit(raiz));
  if (reducido) {
    raiz.querySelector<HTMLElement>('[data-apertura]')?.style.setProperty('display', 'none');
    return () => limpiezas.forEach((l) => l());
  }

  const escritorio = window.matchMedia(CONSULTA_ESCRITORIO).matches;
  let ruedas: Rueda[] = [];
  let smooth: ReturnType<typeof crearSmooth> | null = null;
  if (escritorio) {
    raiz.classList.add('lp--movimiento');
    // virtualScroll: si algún módulo devuelve false, Lenis no procesa ese evento (el módulo ya hizo preventDefault).
    smooth = crearSmooth(Lenis, gsap, ScrollTrigger, (data) => ruedas.every((r) => r(data)));
  }

  const ctx: Contexto = { raiz, gsap, ScrollTrigger, lenis: smooth?.lenis ?? null, escritorio, conApertura };
  let entrada: gsap.core.Timeline | null = null;
  const contexto = gsap.context(() => {
    if (conApertura) entrada = entradaHero(ctx).pause();
    limpiezas.push(iniciarFranjas(ctx));
    limpiezas.push(iniciarPelotas(ctx));
    limpiezas.push(iniciarHero(ctx));
    limpiezas.push(iniciarPizarra(ctx));
    limpiezas.push(iniciarCierre(ctx));
    limpiezas.push(iniciarTonoNav(ctx));
    if (escritorio) {
      limpiezas.push(iniciarPasos(ctx, (fn) => ruedas.push(fn)));
      limpiezas.push(iniciarPanorama(ctx));
      limpiezas.push(iniciarDeportes(ctx));
    }
  }, raiz);

  if (conApertura) {
    const apertura = contexto.add(() => iniciarApertura(ctx)) as unknown as ReturnType<typeof iniciarApertura>;
    limpiezas.push(apertura.limpiar);
    apertura.listo.then(() => entrada?.play());
  }

  // Las fuentes y el ajuste de tamaños cambian alturas: recalcular los tramos fijos cuando todo está listo.
  const refrescar = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(refrescar).catch(() => {});
  window.addEventListener('load', refrescar);

  return () => {
    window.removeEventListener('load', refrescar);
    ruedas = [];
    limpiezas.forEach((l) => l());
    contexto.revert();
    smooth?.limpiar();
    raiz.classList.remove('lp--movimiento');
  };
}

// La barra fija cambia de tono según la sección que tiene debajo (papel y amarillo piden foco marino).
function iniciarTonoNav({ raiz, ScrollTrigger }: Contexto): Limpieza {
  const nav = document.querySelector<HTMLElement>('.lp-nav');
  if (!nav) return () => {};
  const secciones = Array.from(raiz.querySelectorAll<HTMLElement>('.lp-sec[data-tono], .lp-sec [data-tono]'));
  const triggers = secciones.map((s) =>
    ScrollTrigger.create({
      trigger: s,
      start: 'top 40px',
      end: 'bottom 40px',
      onToggle: (self) => {
        if (self.isActive) nav.dataset.tonoNav = s.dataset.tono ?? 'marino';
      },
    }),
  );
  return () => {
    triggers.forEach((t) => t.kill());
    nav.dataset.tonoNav = 'marino';
  };
}

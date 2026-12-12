// Tipos compartidos del motor de la portada. Cada módulo recibe el contexto y devuelve su limpieza.
import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

export type Contexto = {
  raiz: HTMLElement;
  gsap: typeof Gsap;
  ScrollTrigger: typeof ST;
  /** Lenis solo existe con movimiento de escritorio; en pantallas chicas el scroll es nativo. */
  lenis: Lenis | null;
  /** true con pantalla grande, puntero fino y sin movimiento reducido. */
  escritorio: boolean;
  /** true si esta visita muestra la apertura (primera de la sesión). */
  conApertura: boolean;
};

export type Limpieza = () => void;

/** Lee una variable --lp-* ya resuelta, para pintar en canvas. */
export function colorLp(raiz: HTMLElement, nombre: string): string {
  return getComputedStyle(raiz).getPropertyValue(`--lp-${nombre}`).trim() || '#002D69';
}

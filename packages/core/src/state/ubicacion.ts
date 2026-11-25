// Ubicación del repartidor para Operación en vivo. Es opcional: arranca apagada y solo la activa la propia persona.
// Solo web por ahora (navigator.geolocation). El servidor guarda la posición únicamente si está disponible o con una entrega.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { dejarDeCompartirUbicacion, reportarUbicacion } from '../backend/api';

const CLAVE = 'tuki.ubicacion';
const CADA_MS = 15_000;

export type EstadoUbicacion = 'apagada' | 'activando' | 'compartiendo' | 'denegada' | 'no_soportada' | 'error';

function almacen(): Storage | null {
  try {
    return Platform.OS === 'web' && 'localStorage' in globalThis ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}
const soportada = () => Platform.OS === 'web' && typeof navigator !== 'undefined' && 'geolocation' in navigator;

/** `puedeCompartir`: disponible o con entrega en curso. Si es false no se envía nada y se avisa al servidor. */
export function useCompartirUbicacion(puedeCompartir: boolean) {
  const [quiere, setQuiere] = useState<boolean>(() => almacen()?.getItem(CLAVE) === '1');
  const [estado, setEstado] = useState<EstadoUbicacion>(soportada() ? 'apagada' : 'no_soportada');
  const ultima = useRef<GeolocationPosition | null>(null);
  const habiaCompartido = useRef(false);

  const cambiar = useCallback((v: boolean) => {
    setQuiere(v);
    try { almacen()?.setItem(CLAVE, v ? '1' : '0'); } catch { /* sin almacenamiento: queda solo en esta sesión */ }
  }, []);

  useEffect(() => {
    if (!soportada()) return;
    if (!quiere || !puedeCompartir) {
      setEstado('apagada');
      // Solo avisamos al servidor si antes estábamos compartiendo: así no hay una llamada de más al abrir la pantalla.
      if (habiaCompartido.current) void dejarDeCompartirUbicacion().catch(() => undefined);
      habiaCompartido.current = false;
      return;
    }
    setEstado('activando');
    habiaCompartido.current = true;
    const enviar = () => {
      const p = ultima.current;
      if (!p) return;
      reportarUbicacion({
        lat: p.coords.latitude, lng: p.coords.longitude,
        precision: p.coords.accuracy ?? undefined,
        rumbo: p.coords.heading != null && !Number.isNaN(p.coords.heading) ? Math.round(p.coords.heading) : undefined,
        velocidad: p.coords.speed != null && !Number.isNaN(p.coords.speed) ? p.coords.speed : undefined,
      }).then(() => setEstado('compartiendo')).catch(() => setEstado('error'));
    };
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const primera = ultima.current === null;
        ultima.current = p;
        if (primera) enviar();
      },
      (e) => setEstado(e.code === e.PERMISSION_DENIED ? 'denegada' : 'error'),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 },
    );
    const timer = setInterval(enviar, CADA_MS);
    return () => {
      navigator.geolocation.clearWatch(id);
      clearInterval(timer);
      ultima.current = null;
    };
  }, [quiere, puedeCompartir]);

  return { quiere, estado, cambiar };
}

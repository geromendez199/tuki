// La gestión del comercio vive ahora en /comercio (modo Comercio de la app única).
import { Redirect } from 'expo-router';

export default function MiNegocio() {
  return <Redirect href="/comercio" />;
}

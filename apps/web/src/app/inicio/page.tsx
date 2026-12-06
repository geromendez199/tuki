import { redirect } from 'next/navigation';

// La landing vive en `/`. Esta ruta queda como redirección para enlaces viejos.
export default function Inicio() {
  redirect('/');
}

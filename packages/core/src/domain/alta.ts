// Alta de comercios que hoy atienden por mostrador y teléfono.
// La titularidad se verifica antes de habilitar ventas: nada se publica hasta que la solicitud esté verificada.

export type MetodoTitularidad = 'constancia_inscripcion' | 'visita_presencial' | 'cbu_titular';
export type EstadoAlta = 'pendiente' | 'documentos_recibidos' | 'verificada' | 'rechazada';

export interface FormularioAlta {
  nombreComercial: string;
  rubro: string;
  barrio: string;
  direccion: string;
  referencia: string;
  horarioTexto: string;
  responsableNombre: string;
  metodo: MetodoTitularidad;
}

export interface SolicitudAlta {
  id: string;
  numero: number;
  codigo: string;
  nombreComercial: string;
  metodo: MetodoTitularidad;
  estado: EstadoAlta;
  creadaEn: string;
}

export const METODOS_TITULARIDAD: { id: MetodoTitularidad; titulo: string; detalle: string }[] = [
  {
    id: 'constancia_inscripcion',
    titulo: 'Constancia de inscripción',
    detalle: 'Subís la constancia de CUIT y un documento del responsable. La revisamos en uno o dos días hábiles.',
  },
  {
    id: 'visita_presencial',
    titulo: 'Visita al local',
    detalle: 'Un miembro de Atención Tuki pasa a verificar el local y la titularidad. Se coordina por teléfono.',
  },
  {
    id: 'cbu_titular',
    titulo: 'Cuenta a nombre del titular',
    detalle: 'Una cuenta bancaria a nombre del titular confirma quién cobra. Sirve para habilitar ventas con pago.',
  },
];

export const RUBROS_ALTA = [
  'Comida preparada',
  'Alimentos y compras diarias',
  'Ropa, calzado y accesorios',
  'Deportes y aire libre',
  'Hogar, muebles y electro',
  'Ferretería, obra y campo',
  'Tecnología y comunicación',
  'Libros, regalos e infancias',
  'Mascotas',
  'Belleza, bienestar y atención profesional',
  'Autos, motos y movilidad',
  'Oficios, mantenimiento y logística',
  'Otro rubro',
];

// Documentación que pide cada método. La carga de archivos llega con el almacenamiento del servidor.
export function documentosRequeridos(metodo: MetodoTitularidad): string[] {
  switch (metodo) {
    case 'constancia_inscripcion':
      return ['Constancia de inscripción (CUIT)', 'Documento del responsable', 'Foto de la fachada'];
    case 'visita_presencial':
      return ['Documento del responsable (se presenta en la visita)', 'Foto de la fachada'];
    case 'cbu_titular':
      return ['Constancia de CBU a nombre del titular', 'Documento del responsable'];
  }
}

export function validarAlta(f: FormularioAlta): Partial<Record<keyof FormularioAlta, string>> {
  const errores: Partial<Record<keyof FormularioAlta, string>> = {};
  if (f.nombreComercial.trim().length < 3) errores.nombreComercial = 'Escribí el nombre con al menos 3 letras';
  if (!f.rubro) errores.rubro = 'Elegí un rubro';
  if (!f.barrio) errores.barrio = 'Elegí un barrio';
  if (f.direccion.trim().length < 5) errores.direccion = 'Escribí calle y altura';
  if (f.horarioTexto.trim().length < 5) errores.horarioTexto = 'Contanos los días y horarios de atención';
  if (f.responsableNombre.trim().length < 3) errores.responsableNombre = 'Escribí el nombre del responsable';
  return errores;
}

export function codigoAlta(numero: number): string {
  return `ALT-${String(numero).padStart(4, "0")}`;
}

// Pasos visibles de una solicitud según su estado en el servidor.
export function pasosAlta(estado: EstadoAlta): { texto: string; hecho: boolean }[] {
  const orden: EstadoAlta[] = ["pendiente", "documentos_recibidos", "verificada"];
  const i = estado === "rechazada" ? 0 : orden.indexOf(estado);
  return [
    { texto: "Solicitud recibida", hecho: true },
    { texto: "Documentación recibida", hecho: i >= 1 },
    { texto: "Titularidad verificada", hecho: i >= 2 },
    { texto: "Comercio habilitado para vender", hecho: false },
  ];
}

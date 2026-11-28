// Taxonomía de rubros de Tuki: 14 categorías y sus subcategorías.
// Cada local y cada solicitud de alta guarda el nombre de su subcategoría (locales.rubro).
// La tabla public.rubros (migración 20261124080000) tiene los mismos nombres y es la que valida el servidor.

export interface Subcategoria {
  nombre: string;
  ejemplos: string;
}

export interface Categoria {
  id: string;
  nombre: string;
  subcategorias: Subcategoria[];
}

export const CATEGORIAS: Categoria[] = [
  {
    id: 'gastronomia',
    nombre: 'Gastronomía y Salidas',
    subcategorias: [
      { nombre: 'Restaurantes y Parrillas', ejemplos: 'Bodegones, parrillas tradicionales, restaurantes gourmet, tenedor libre' },
      { nombre: 'Comida Rápida y Minutas', ejemplos: 'Hamburgueserías, lomiterías, pizzerías, empanadas, sándwiches, rotiserías' },
      { nombre: 'Cafeterías y Merienda', ejemplos: 'Cafés de especialidad, confiterías, casas de té, panaderías con salón' },
      { nombre: 'Bares y Cervecerías', ejemplos: 'Cervecerías artesanales, pubs, bares de tragos, patios cerveceros' },
      { nombre: 'Heladerías y Postres', ejemplos: 'Heladerías artesanales, pastelerías, chocolaterías' },
      { nombre: 'Bebidas y Vinotecas', ejemplos: 'Vinotecas, distribuidoras de bebidas (con venta al público), kioscos 24 hs' },
    ],
  },
  {
    id: 'alimentacion',
    nombre: 'Alimentación y Consumo Masivo',
    subcategorias: [
      { nombre: 'Supermercados y Autoservicios', ejemplos: 'Hipermercados, supermercados locales, despensas de barrio, minimercados' },
      { nombre: 'Carnicerías, Pollerías y Pescaderías', ejemplos: 'Carnicerías tradicionales, granjas, pescaderías' },
      { nombre: 'Verdulerías y Fruterías', ejemplos: 'Verdulerías de barrio, mercados de productos frescos' },
      { nombre: 'Panaderías y Fiambrerías', ejemplos: 'Panaderías tradicionales, fábricas de pastas frescas, fiambrerías y queserías' },
      { nombre: 'Dietéticas y Productos Naturales', ejemplos: 'Dietéticas, almacenes orgánicos, venta de frutos secos y productos sin TACC' },
    ],
  },
  {
    id: 'salud',
    nombre: 'Salud y Bienestar',
    subcategorias: [
      { nombre: 'Farmacias y Perfumerías', ejemplos: 'Farmacias de turno y comerciales, perfumerías, herboristerías' },
      { nombre: 'Consultorios Médicos y Clínicas', ejemplos: 'Clínicas privadas, sanatorios, centros médicos, consultorios particulares (por especialidad)' },
      { nombre: 'Odontología', ejemplos: 'Consultorios odontológicos, ortodoncia, estética dental' },
      { nombre: 'Kinesiología y Rehabilitación', ejemplos: 'Centros de kinesiología, fisioterapia, osteopatía, quiropraxia' },
      { nombre: 'Psicología y Salud Mental', ejemplos: 'Psicólogos, psiquiatras, psicopedagogos, fonoaudiólogos' },
      { nombre: 'Nutrición', ejemplos: 'Nutricionistas, centros de control de peso' },
      { nombre: 'Ópticas y Ortopedias', ejemplos: 'Ópticas, contactología, venta y alquiler de insumos ortopédicos' },
      { nombre: 'Laboratorios y Diagnóstico', ejemplos: 'Laboratorios de análisis clínicos, centros de diagnóstico por imágenes' },
    ],
  },
  {
    id: 'estetica',
    nombre: 'Estética, Belleza y Cuidado Personal',
    subcategorias: [
      { nombre: 'Peluquerías y Barberías', ejemplos: 'Peluquerías unisex, barberías, colorimetría' },
      { nombre: 'Estética Facial y Corporal', ejemplos: 'Centros de estética, depilación definitiva, masajes, spa, cosmetología' },
      { nombre: 'Uñas y Pestañas', ejemplos: 'Manicuría, pedicuría, esculpidas, lifting de pestañas, perfilado de cejas' },
      { nombre: 'Tatuajes y Piercings', ejemplos: 'Estudios de tatuajes, perforaciones' },
    ],
  },
  {
    id: 'indumentaria',
    nombre: 'Indumentaria, Calzado y Accesorios',
    subcategorias: [
      { nombre: 'Ropa Femenina, Masculina y Unisex', ejemplos: 'Boutiques, locales multimarca, indumentaria urbana y formal' },
      { nombre: 'Indumentaria Infantil y Bebés', ejemplos: 'Ropa para niños, bebés, futuros papás' },
      { nombre: 'Indumentaria Deportiva', ejemplos: 'Locales de ropa deportiva, running, ciclismo, fútbol' },
      { nombre: 'Calzado y Marroquinería', ejemplos: 'Zapaterías, zapatillerías, carteras, mochilas, valijas' },
      { nombre: 'Joyerías, Relojerías y Bijouterie', ejemplos: 'Joyerías, relojerías, accesorios de moda' },
      { nombre: 'Lencería y Trajes de Baño', ejemplos: 'Lencería, corsetería, mallas' },
      { nombre: 'Mercerías y Telas', ejemplos: 'Mercerías, venta de telas por metro, arreglos de ropa / modistas' },
    ],
  },
  {
    id: 'hogar',
    nombre: 'Hogar, Construcción y Decoración',
    subcategorias: [
      { nombre: 'Ferreterías y Corralones', ejemplos: 'Ferreterías de barrio, corralones de materiales (venta minorista), pinturerías' },
      { nombre: 'Mueblerías y Decoración', ejemplos: 'Mueblerías, bazares, blanquería, cortinería, iluminación' },
      { nombre: 'Electrodomésticos y Tecnología para el Hogar', ejemplos: 'Casas de electrodomésticos, climatización (aires acondicionados, calefacción)' },
      { nombre: 'Viveros y Jardinería', ejemplos: 'Viveros, venta de plantas, insumos de jardinería, mantenimiento de piletas' },
      { nombre: 'Limpieza y Descartables', ejemplos: 'Artículos de limpieza sueltos y envasados, papeleras, descartables' },
    ],
  },
  {
    id: 'oficios',
    nombre: 'Servicios para el Hogar y Mantenimiento',
    subcategorias: [
      { nombre: 'Plomería y Gas', ejemplos: 'Plomeros, gasistas matriculados, destapaciones' },
      { nombre: 'Electricidad y Climatización', ejemplos: 'Electricistas matriculados, instalación y service de aires acondicionados y refrigeración' },
      { nombre: 'Albañilería y Pintura', ejemplos: 'Albañiles, pintores de obra, durlock/construcción en seco, techistas' },
      { nombre: 'Herrería y Carpintería', ejemplos: 'Herreros de obra, carpinteros, aberturas de aluminio/PVC' },
      { nombre: 'Cerrajería', ejemplos: 'Cerrajerías domiciliarias y del automotor (24 hs)' },
      { nombre: 'Fletes, Mudanzas y Volquetes', ejemplos: 'Fletes locales, servicio de mudanzas, alquiler de volquetes' },
      { nombre: 'Jardinería y Control de Plagas', ejemplos: 'Corte de pasto, poda, fumigación y desinfección domiciliaria' },
      { nombre: 'Servicio Técnico de Electrodomésticos', ejemplos: 'Reparación de lavarropas, heladeras, televisores y pequeños electrodomésticos' },
    ],
  },
  {
    id: 'automotor',
    nombre: 'Automotor, Motos y Movilidad',
    subcategorias: [
      { nombre: 'Talleres Mecánicos y Electricidad', ejemplos: 'Mecánica ligera e integral, inyección electrónica, electricidad del automotor' },
      { nombre: 'Gomerías y Alineación', ejemplos: 'Gomerías, venta de neumáticos, alineación y balanceo, tren delantero' },
      { nombre: 'Lubricentros y Lavaderos', ejemplos: 'Cambio de aceite y filtros, lavaderos de autos, detailing/estética vehicular' },
      { nombre: 'Chapa, Pintura y Cristales', ejemplos: 'Talleres de chapa y pintura, parabrisas, polarizados' },
      { nombre: 'Repuestos y Accesorios', ejemplos: 'Casas de repuestos (autos y motos), baterías, equipamiento 4x4' },
      { nombre: 'Concesionarias y Agencias', ejemplos: 'Venta de autos y motos (0km y usados), gestoría del automotor' },
      { nombre: 'Bicicleterías', ejemplos: 'Venta de bicicletas, repuestos y taller de reparación' },
      { nombre: 'Auxilio y Remolques', ejemplos: 'Servicio de grúa y auxilio mecánico' },
    ],
  },
  {
    id: 'mascotas',
    nombre: 'Mascotas y Veterinarias',
    subcategorias: [
      { nombre: 'Veterinarias', ejemplos: 'Clínicas veterinarias, atención a domicilio, urgencias' },
      { nombre: 'Pet Shops y Forrajerías', ejemplos: 'Venta de alimento balanceado, accesorios, juguetes' },
      { nombre: 'Peluquería Canina y Guarderías', ejemplos: 'Baño y corte, paseadores, guarderías de mascotas' },
    ],
  },
  {
    id: 'tecnologia',
    nombre: 'Tecnología, Electrónica y Comunicación',
    subcategorias: [
      { nombre: 'Telefonía Celular', ejemplos: 'Venta de equipos, accesorios (fundas, templados), servicio técnico de celulares' },
      { nombre: 'Computación e Informática', ejemplos: 'Venta de PC y notebooks, insumos, reparación de computadoras, redes/Wi-Fi' },
      { nombre: 'Fotografía, Video e Imprenta', ejemplos: 'Fotógrafos sociales/comerciales, imprentas digitales, gráficas, cartelería, fotocopias' },
    ],
  },
  {
    id: 'deporte',
    nombre: 'Deporte, Recreación y Cultura',
    subcategorias: [
      { nombre: 'Gimnasios y Entrenamiento', ejemplos: 'Gimnasios de musculación, crossfit, funcional, pilates, yoga' },
      { nombre: 'Canchas y Clubes', ejemplos: 'Alquiler de canchas (fútbol 5, pádel, tenis), piletas climatizadas, clubes sociales y deportivos' },
      { nombre: 'Academias y Talleres', ejemplos: 'Escuelas de danza, música, arte, teatro, artes marciales' },
      { nombre: 'Librerías y Jugueterías', ejemplos: 'Librerías comerciales y escolares, jugueterías, regalerías, cotillón' },
    ],
  },
  {
    id: 'educacion',
    nombre: 'Educación y Capacitación',
    subcategorias: [
      { nombre: 'Idiomas', ejemplos: 'Institutos de inglés y otros idiomas, profesores particulares' },
      { nombre: 'Apoyo Escolar y Universitario', ejemplos: 'Clases particulares, preparación de exámenes' },
      { nombre: 'Jardines y Guarderías', ejemplos: 'Jardines maternales, guarderías infantiles' },
      { nombre: 'Capacitación y Oficios', ejemplos: 'Escuelas de manejo, cursos de capacitación laboral, informática' },
    ],
  },
  {
    id: 'profesionales',
    nombre: 'Servicios Profesionales y Financieros',
    subcategorias: [
      { nombre: 'Inmobiliarias', ejemplos: 'Compra, venta y alquiler de propiedades, tasaciones, administración de consorcios' },
      { nombre: 'Estudios Contables y Jurídicos', ejemplos: 'Contadores, abogados, escribanías, gestorías' },
      { nombre: 'Seguros', ejemplos: 'Productores asesores de seguros (auto, hogar, vida, ART)' },
      { nombre: 'Finanzas y Cambios', ejemplos: 'Casas de cambio, financieras, préstamos, cobro de servicios (Pago Fácil / Rapipago)' },
      { nombre: 'Marketing, Diseño y Web', ejemplos: 'Agencias de publicidad, diseño gráfico, desarrollo web, community managers' },
      { nombre: 'Arquitectura e Ingeniería', ejemplos: 'Estudios de arquitectura, maestros mayores de obra, agrimensores' },
    ],
  },
  {
    id: 'eventos',
    nombre: 'Eventos y Turismo',
    subcategorias: [
      { nombre: 'Fotografía y Video', ejemplos: 'Fotografía y video de eventos, aéreos con drone, inmobiliarios y de empresas' },
      { nombre: 'Salones y Organización', ejemplos: 'Salones de fiestas infantiles y eventos, quintas en alquiler, organizadores de eventos' },
      { nombre: 'Catering y Barras', ejemplos: 'Servicios de catering, barras móviles, alquiler de vajilla y livings' },
      { nombre: 'Sonido, Iluminación y DJ', ejemplos: 'Alquiler de sonido, DJs, animación' },
      { nombre: 'Turismo y Alojamiento', ejemplos: 'Agencias de viajes, hoteles, apart hoteles, departamentos temporarios, remises y traslados' },
    ],
  },
];

export const SUBCATEGORIAS: Subcategoria[] = CATEGORIAS.flatMap((c) => c.subcategorias);

// Rubro por defecto de la gastronomía: es lo que usa la cena para tres.
const GASTRONOMIA = new Set(CATEGORIAS[0].subcategorias.map((s) => s.nombre));

export function esGastronomia(rubro: string): boolean {
  return GASTRONOMIA.has(rubro);
}

export function categoriaDeRubro(rubro: string): Categoria | undefined {
  return CATEGORIAS.find((c) => c.subcategorias.some((s) => s.nombre === rubro));
}

-- Taxonomía de rubros: 14 categorías y sus subcategorías. Espejo de packages/core/src/domain/rubros.ts.
-- locales.rubro y solicitudes_alta.rubro pasan a referenciar el nombre de la subcategoría.

create table if not exists public.rubros (
  nombre text primary key check (length(nombre) between 3 and 80),
  categoria text not null,
  orden int not null unique
);

alter table public.rubros enable row level security;
grant select on public.rubros to anon, authenticated;
create policy rubros_lectura on public.rubros for select to anon, authenticated using (true);

insert into public.rubros (nombre, categoria, orden) values
  ('Restaurantes y Parrillas', 'Gastronomía y Salidas', 1),
  ('Comida Rápida y Minutas', 'Gastronomía y Salidas', 2),
  ('Cafeterías y Merienda', 'Gastronomía y Salidas', 3),
  ('Bares y Cervecerías', 'Gastronomía y Salidas', 4),
  ('Heladerías y Postres', 'Gastronomía y Salidas', 5),
  ('Bebidas y Vinotecas', 'Gastronomía y Salidas', 6),
  ('Supermercados y Autoservicios', 'Alimentación y Consumo Masivo', 7),
  ('Carnicerías, Pollerías y Pescaderías', 'Alimentación y Consumo Masivo', 8),
  ('Verdulerías y Fruterías', 'Alimentación y Consumo Masivo', 9),
  ('Panaderías y Fiambrerías', 'Alimentación y Consumo Masivo', 10),
  ('Dietéticas y Productos Naturales', 'Alimentación y Consumo Masivo', 11),
  ('Farmacias y Perfumerías', 'Salud y Bienestar', 12),
  ('Consultorios Médicos y Clínicas', 'Salud y Bienestar', 13),
  ('Odontología', 'Salud y Bienestar', 14),
  ('Kinesiología y Rehabilitación', 'Salud y Bienestar', 15),
  ('Psicología y Salud Mental', 'Salud y Bienestar', 16),
  ('Nutrición', 'Salud y Bienestar', 17),
  ('Ópticas y Ortopedias', 'Salud y Bienestar', 18),
  ('Laboratorios y Diagnóstico', 'Salud y Bienestar', 19),
  ('Peluquerías y Barberías', 'Estética, Belleza y Cuidado Personal', 20),
  ('Estética Facial y Corporal', 'Estética, Belleza y Cuidado Personal', 21),
  ('Uñas y Pestañas', 'Estética, Belleza y Cuidado Personal', 22),
  ('Tatuajes y Piercings', 'Estética, Belleza y Cuidado Personal', 23),
  ('Ropa Femenina, Masculina y Unisex', 'Indumentaria, Calzado y Accesorios', 24),
  ('Indumentaria Infantil y Bebés', 'Indumentaria, Calzado y Accesorios', 25),
  ('Indumentaria Deportiva', 'Indumentaria, Calzado y Accesorios', 26),
  ('Calzado y Marroquinería', 'Indumentaria, Calzado y Accesorios', 27),
  ('Joyerías, Relojerías y Bijouterie', 'Indumentaria, Calzado y Accesorios', 28),
  ('Lencería y Trajes de Baño', 'Indumentaria, Calzado y Accesorios', 29),
  ('Mercerías y Telas', 'Indumentaria, Calzado y Accesorios', 30),
  ('Ferreterías y Corralones', 'Hogar, Construcción y Decoración', 31),
  ('Mueblerías y Decoración', 'Hogar, Construcción y Decoración', 32),
  ('Electrodomésticos y Tecnología para el Hogar', 'Hogar, Construcción y Decoración', 33),
  ('Viveros y Jardinería', 'Hogar, Construcción y Decoración', 34),
  ('Limpieza y Descartables', 'Hogar, Construcción y Decoración', 35),
  ('Plomería y Gas', 'Servicios para el Hogar y Mantenimiento', 36),
  ('Electricidad y Climatización', 'Servicios para el Hogar y Mantenimiento', 37),
  ('Albañilería y Pintura', 'Servicios para el Hogar y Mantenimiento', 38),
  ('Herrería y Carpintería', 'Servicios para el Hogar y Mantenimiento', 39),
  ('Cerrajería', 'Servicios para el Hogar y Mantenimiento', 40),
  ('Fletes, Mudanzas y Volquetes', 'Servicios para el Hogar y Mantenimiento', 41),
  ('Jardinería y Control de Plagas', 'Servicios para el Hogar y Mantenimiento', 42),
  ('Servicio Técnico de Electrodomésticos', 'Servicios para el Hogar y Mantenimiento', 43),
  ('Talleres Mecánicos y Electricidad', 'Automotor, Motos y Movilidad', 44),
  ('Gomerías y Alineación', 'Automotor, Motos y Movilidad', 45),
  ('Lubricentros y Lavaderos', 'Automotor, Motos y Movilidad', 46),
  ('Chapa, Pintura y Cristales', 'Automotor, Motos y Movilidad', 47),
  ('Repuestos y Accesorios', 'Automotor, Motos y Movilidad', 48),
  ('Concesionarias y Agencias', 'Automotor, Motos y Movilidad', 49),
  ('Bicicleterías', 'Automotor, Motos y Movilidad', 50),
  ('Auxilio y Remolques', 'Automotor, Motos y Movilidad', 51),
  ('Veterinarias', 'Mascotas y Veterinarias', 52),
  ('Pet Shops y Forrajerías', 'Mascotas y Veterinarias', 53),
  ('Peluquería Canina y Guarderías', 'Mascotas y Veterinarias', 54),
  ('Telefonía Celular', 'Tecnología, Electrónica y Comunicación', 55),
  ('Computación e Informática', 'Tecnología, Electrónica y Comunicación', 56),
  ('Fotografía, Video e Imprenta', 'Tecnología, Electrónica y Comunicación', 57),
  ('Gimnasios y Entrenamiento', 'Deporte, Recreación y Cultura', 58),
  ('Canchas y Clubes', 'Deporte, Recreación y Cultura', 59),
  ('Academias y Talleres', 'Deporte, Recreación y Cultura', 60),
  ('Librerías y Jugueterías', 'Deporte, Recreación y Cultura', 61),
  ('Idiomas', 'Educación y Capacitación', 62),
  ('Apoyo Escolar y Universitario', 'Educación y Capacitación', 63),
  ('Jardines y Guarderías', 'Educación y Capacitación', 64),
  ('Capacitación y Oficios', 'Educación y Capacitación', 65),
  ('Inmobiliarias', 'Servicios Profesionales y Financieros', 66),
  ('Estudios Contables y Jurídicos', 'Servicios Profesionales y Financieros', 67),
  ('Seguros', 'Servicios Profesionales y Financieros', 68),
  ('Finanzas y Cambios', 'Servicios Profesionales y Financieros', 69),
  ('Marketing, Diseño y Web', 'Servicios Profesionales y Financieros', 70),
  ('Arquitectura e Ingeniería', 'Servicios Profesionales y Financieros', 71),
  ('Salones y Organización', 'Eventos y Turismo', 72),
  ('Catering y Barras', 'Eventos y Turismo', 73),
  ('Sonido, Iluminación y DJ', 'Eventos y Turismo', 74),
  ('Turismo y Alojamiento', 'Eventos y Turismo', 75)
on conflict (nombre) do nothing;

-- Datos existentes: los locales demo pasan a su subcategoría real.
update public.locales set rubro = case id
  when 'loc-roca' then 'Comida Rápida y Minutas'
  when 'loc-oeste' then 'Comida Rápida y Minutas'
  when 'loc-yrigoyen' then 'Restaurantes y Parrillas'
  when 'loc-libreria-roca' then 'Librerías y Jugueterías'
  else rubro end
where rubro in ('Comida preparada', 'Libros, regalos e infancias');

alter table public.locales alter column rubro drop default;
alter table public.locales add constraint locales_rubro_fkey foreign key (rubro) references public.rubros(nombre);
alter table public.solicitudes_alta add constraint solicitudes_alta_rubro_fkey foreign key (rubro) references public.rubros(nombre);

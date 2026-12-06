-- Países y ciudades: Argentina (ARS, Buenos Aires) y España (EUR, Europe/Madrid).
-- Cada ciudad fija país, moneda y zona horaria. Los locales heredan la ciudad y su zona.
-- Medios de cobro por local: Argentina usa Mercado Pago; España cobra por transferencia y/o en efectivo.

alter table public.cities
  add column pais text not null default 'AR' check (pais in ('AR', 'ES')),
  add column moneda text not null default 'ARS' check (moneda in ('ARS', 'EUR')),
  add column zona_horaria text not null default 'America/Argentina/Buenos_Aires'
    check (char_length(zona_horaria) between 3 and 64),
  add constraint cities_pais_moneda check ((pais = 'AR' and moneda = 'ARS') or (pais = 'ES' and moneda = 'EUR'));

update public.cities set pais = 'AR', moneda = 'ARS', zona_horaria = 'America/Argentina/Buenos_Aires'
  where slug = 'rafaela';

insert into public.cities (slug, nombre, provincia, pais, moneda, zona_horaria) values
  ('madrid', 'Madrid', 'Comunidad de Madrid', 'ES', 'EUR', 'Europe/Madrid')
on conflict (slug) do nothing;

alter table public.venues
  add column medios_cobro text[] not null default array['mercadopago']::text[]
    check (cardinality(medios_cobro) between 1 and 3 and medios_cobro <@ array['mercadopago', 'transferencia', 'efectivo']::text[]);

update public.venues v
   set medios_cobro = array['transferencia', 'efectivo']::text[]
  from public.cities c
 where c.id = v.ciudad_id and c.pais = 'ES';

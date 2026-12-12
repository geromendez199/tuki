import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  detalleDireccion,
  direccionDesdeFeature,
  normalizarProvincia,
  PROVINCIAS_AR,
  sugerenciasDesdePhoton,
  textoDireccion,
} from './direcciones';

const feature = (props: Record<string, unknown>, coordenadas: unknown = [-61.4867, -31.2503]) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: coordenadas },
  properties: { countrycode: 'AR', osm_type: 'N', osm_id: 1, ...props },
});

describe('normalizarProvincia', () => {
  it('reconoce cada provincia con su nombre exacto', () => {
    for (const p of PROVINCIAS_AR) assert.equal(normalizarProvincia(p), p);
  });
  it('ignora acentos, mayúsculas y el prefijo "Provincia de"', () => {
    assert.equal(normalizarProvincia('Provincia de Santa Fe'), 'Santa Fe');
    assert.equal(normalizarProvincia('cordoba'), 'Córdoba');
    assert.equal(normalizarProvincia('TUCUMAN'), 'Tucumán');
    assert.equal(normalizarProvincia('Provincia del Neuquén'), 'Neuquén');
  });
  it('lleva los nombres de la Ciudad de Buenos Aires a uno solo', () => {
    assert.equal(normalizarProvincia('CABA'), 'Ciudad Autónoma de Buenos Aires');
    assert.equal(normalizarProvincia('Ciudad de Buenos Aires'), 'Ciudad Autónoma de Buenos Aires');
    assert.equal(normalizarProvincia('Autonomous City of Buenos Aires'), 'Ciudad Autónoma de Buenos Aires');
  });
  it('rechaza lo que no es una provincia argentina', () => {
    assert.equal(normalizarProvincia('Comunidad de Madrid'), null);
    assert.equal(normalizarProvincia('Texas'), null);
    assert.equal(normalizarProvincia(''), null);
    assert.equal(normalizarProvincia(null), null);
  });
});

describe('direccionDesdeFeature', () => {
  it('arma una sugerencia completa con calle, número, ciudad, provincia y coordenadas', () => {
    const d = direccionDesdeFeature(
      feature({ street: 'Bv. Lehmann', housenumber: '1200', city: 'Rafaela', state: 'Santa Fe', postcode: 'S2300', district: 'Centro' }),
    );
    assert.ok(d);
    assert.equal(textoDireccion(d), 'Bv. Lehmann 1200');
    assert.equal(d.ciudad, 'Rafaela');
    assert.equal(d.provincia, 'Santa Fe');
    assert.equal(d.latitud, -31.2503);
    assert.equal(d.longitud, -61.4867);
    assert.equal(detalleDireccion(d), 'Centro, Rafaela, Santa Fe');
  });
  it('acepta una calle sin número', () => {
    const d = direccionDesdeFeature(feature({ type: 'street', name: 'Avenida Mitre', city: 'Rafaela', state: 'Santa Fe' }));
    assert.equal(d?.numero, null);
    assert.equal(textoDireccion(d!), 'Avenida Mitre');
  });
  it('descarta lo que no es de Argentina (código de país o coordenadas)', () => {
    assert.equal(direccionDesdeFeature(feature({ street: 'Calle Mayor', housenumber: '1', city: 'Madrid', state: 'Comunidad de Madrid', countrycode: 'ES' }, [-3.7038, 40.4168])), null);
    assert.equal(direccionDesdeFeature(feature({ street: 'Calle Mayor', housenumber: '1', city: 'Madrid', state: 'Santa Fe' }, [-3.7038, 40.4168])), null);
  });
  it('descarta resultados sin calle, sin ciudad o con provincia desconocida', () => {
    assert.equal(direccionDesdeFeature(feature({ name: 'Rafaela', type: 'city', state: 'Santa Fe' })), null);
    assert.equal(direccionDesdeFeature(feature({ street: 'Mitre', state: 'Santa Fe' })), null);
    assert.equal(direccionDesdeFeature(feature({ street: 'Mitre', city: 'Rafaela', state: 'Texas' })), null);
  });
  it('descarta entradas mal formadas sin romper', () => {
    for (const x of [null, undefined, 3, 'x', {}, { properties: {} }, feature({ street: 'A', city: 'B', state: 'Santa Fe' }, ['a', 'b']), feature({ street: 'A', city: 'B', state: 'Santa Fe' }, null)]) {
      assert.equal(direccionDesdeFeature(x), null);
    }
  });
  it('limpia etiquetas y caracteres de control del texto', () => {
    const d = direccionDesdeFeature(feature({ street: '<b>Mitre</b>', housenumber: '5', city: 'Rafaela', state: 'Santa Fe' }));
    assert.equal(d?.calle, 'bMitre/b');
  });
  it('en la Ciudad de Buenos Aires usa "Buenos Aires" si no viene la ciudad', () => {
    const d = direccionDesdeFeature(feature({ street: 'Corrientes', housenumber: '1000', state: 'Ciudad Autónoma de Buenos Aires' }, [-58.38, -34.6]));
    assert.equal(d?.ciudad, 'Buenos Aires');
  });
});

describe('sugerenciasDesdePhoton', () => {
  const ok = (id: number, num: string) => feature({ osm_id: id, street: 'Belgrano', housenumber: num, city: 'Rafaela', state: 'Santa Fe' });
  it('quita repetidas y respeta el máximo', () => {
    const r = sugerenciasDesdePhoton({ features: [ok(1, '10'), ok(2, '10'), ok(3, '11'), ok(4, '12')] }, 2);
    assert.deepEqual(r.map((d) => d.numero), ['10', '11']);
  });
  it('devuelve vacío ante respuestas inválidas', () => {
    assert.deepEqual(sugerenciasDesdePhoton(null), []);
    assert.deepEqual(sugerenciasDesdePhoton({}), []);
    assert.deepEqual(sugerenciasDesdePhoton({ features: 'x' }), []);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  detalleDireccion,
  direccionDesdeFeature,
  normalizarProvincia,
  PROVINCIAS_AR,
  analizarConsulta,
  AVISO_APROXIMADA,
  combinarSugerencias,
  direccionesDesdePhoton,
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

describe('direccionesDesdePhoton', () => {
  it('devuelve vacío ante respuestas inválidas', () => {
    assert.deepEqual(direccionesDesdePhoton(null), []);
    assert.deepEqual(direccionesDesdePhoton({}), []);
    assert.deepEqual(direccionesDesdePhoton({ features: 'x' }), []);
  });
});

describe('analizarConsulta', () => {
  it('separa el número de la calle y quita las comas', () => {
    const c = analizarConsulta('Las Violetas 141, Rafaela, Santa Fe');
    assert.equal(c.numero, '141');
    assert.equal(c.texto, 'Las Violetas Rafaela Santa Fe 141');
    assert.equal(c.textoSinNumero, 'Las Violetas Rafaela Santa Fe');
    assert.deepEqual(c.palabras, ['las', 'violetas', 'rafaela', 'santa', 'fe']);
  });
  it('expande abreviaturas y no exige el tipo de vía', () => {
    const c = analizarConsulta('Bv. Lehmann 1200');
    assert.equal(c.textoSinNumero, 'Bulevar Lehmann');
    assert.deepEqual(c.palabras, ['lehmann']);
    assert.equal(analizarConsulta('Gral. Paz N° 55').textoSinNumero, 'General Paz');
    assert.equal(analizarConsulta('Gral. Paz N° 55').numero, '55');
  });
  it('sin número deja el número en null', () => {
    assert.equal(analizarConsulta('Mitre Rafaela').numero, null);
  });
});

// Respuestas reales de Photon (recortadas) para "Las Violetas 141, Rafaela, Santa Fe".
const calleRafaela = feature({ type: 'street', name: 'Las Violetas', city: 'Rafaela', state: 'Santa Fe', postcode: 'S2300', district: 'López', osm_id: 11 }, [-61.5105, -31.2734]);
const calleRafaela2 = feature({ type: 'street', name: 'Las Violetas', city: 'Rafaela', state: 'Santa Fe', postcode: 'S2300', district: 'López', osm_id: 12 }, [-61.4981, -31.2756]);
const lasHeras = feature({ type: 'house', street: 'Las Heras', housenumber: '141', city: 'Rafaela', state: 'Santa Fe', osm_id: 13 });
const violetasVilla = feature({ type: 'house', street: 'Las Violetas', housenumber: '141', city: 'Villa María', state: 'Córdoba', osm_id: 14 }, [-63.27, -32.4]);
const violetasViedma = feature({ type: 'house', street: 'Las Violetas', housenumber: '141', city: 'Viedma', state: 'Río Negro', osm_id: 15 }, [-63.01, -40.82]);

describe('combinarSugerencias', () => {
  const lista = direccionesDesdePhoton({ features: [calleRafaela, calleRafaela2, lasHeras, violetasVilla, violetasViedma] });

  it('"Las Violetas 141, Rafaela, Santa Fe": ofrece la calle de Rafaela con el número escrito y nada más', () => {
    const r = combinarSugerencias(analizarConsulta('Las Violetas 141, Rafaela, Santa Fe'), [lista]);
    assert.equal(r.length, 1);
    assert.equal(textoDireccion(r[0]!), 'Las Violetas 141');
    assert.equal(r[0]!.ciudad, 'Rafaela');
    assert.equal(r[0]!.aproximada, true);
    assert.equal(r[0]!.latitud, null);
    assert.equal(r[0]!.longitud, null);
    assert.match(AVISO_APROXIMADA, /número sin ubicar/);
  });
  it('sin ciudad escrita ofrece cada ciudad que tiene esa calle, con el número', () => {
    const r = combinarSugerencias(analizarConsulta('Las Violetas 141'), [lista]);
    assert.deepEqual(r.map((d) => d.ciudad).sort(), ['Rafaela', 'Viedma', 'Villa María']);
    assert.ok(r.every((d) => d.numero === '141'));
    // La puerta que el mapa sí conoce va antes que la aproximada.
    assert.equal(r[0]!.aproximada, false);
  });
  it('descarta otras calles aunque tengan el mismo número', () => {
    const r = combinarSugerencias(analizarConsulta('Las Violetas 141 Rafaela'), [lista]);
    assert.ok(r.every((d) => d.calle === 'Las Violetas'));
  });
  it('una puerta que el mapa sí tiene no se marca como aproximada', () => {
    const casa = direccionesDesdePhoton({ features: [feature({ type: 'house', street: 'Belgrano', housenumber: '120', city: 'Rafaela', state: 'Santa Fe' })] });
    const r = combinarSugerencias(analizarConsulta('Belgrano 120 Rafaela'), [casa]);
    assert.equal(r[0]!.aproximada, false);
    assert.equal(r[0]!.latitud !== null, true);
  });
  it('un número parcial acepta puertas que empiezan igual y descarta las otras', () => {
    const casas = direccionesDesdePhoton({
      features: [
        feature({ type: 'house', street: 'Belgrano', housenumber: '120', city: 'Rafaela', state: 'Santa Fe', osm_id: 1 }),
        feature({ type: 'house', street: 'Belgrano', housenumber: '999', city: 'Rafaela', state: 'Santa Fe', osm_id: 2 }),
      ],
    });
    const r = combinarSugerencias(analizarConsulta('Belgrano 12 Rafaela'), [casas]);
    assert.deepEqual(r.map((d) => d.numero), ['120']);
  });
  it('escribiendo solo la calle y la ciudad no inventa número', () => {
    const r = combinarSugerencias(analizarConsulta('Las Violetas Rafaela'), [lista]);
    assert.equal(r.length, 1);
    assert.equal(r[0]!.numero, null);
    assert.equal(r[0]!.aproximada, false);
  });
  it('"Bv. Lehmann" encuentra "Boulevard Guillermo Lehmann"', () => {
    const l = direccionesDesdePhoton({ features: [feature({ type: 'street', name: 'Boulevard Guillermo Lehmann', city: 'Rafaela', state: 'Santa Fe' })] });
    const r = combinarSugerencias(analizarConsulta('Bv. Lehmann 1200 Rafaela'), [l]);
    assert.equal(r.length, 1);
    assert.equal(textoDireccion(r[0]!), 'Boulevard Guillermo Lehmann 1200');
  });
  it('si el nombre de la calle es otro, no devuelve nada', () => {
    assert.deepEqual(combinarSugerencias(analizarConsulta('Calle Inexistente 5 Rafaela'), [lista]), []);
  });
  it('respeta el máximo y no repite', () => {
    const muchas = direccionesDesdePhoton({
      features: Array.from({ length: 10 }, (_, i) => feature({ type: 'house', street: 'Mitre', housenumber: String(100 + i), city: 'Rafaela', state: 'Santa Fe', osm_id: i })),
    });
    assert.equal(combinarSugerencias(analizarConsulta('Mitre 10 Rafaela'), [muchas, muchas], 4).length, 4);
  });
});

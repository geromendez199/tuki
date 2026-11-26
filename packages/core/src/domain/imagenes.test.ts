import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urlImagen } from './imagenes';

test('VTEX: inserta el tamaño en la ruta', () => {
  assert.equal(urlImagen('https://redsport.vteximg.com.br/arquivos/ids/1002183/GA02.jpg?v=1', 170), 'https://redsport.vteximg.com.br/arquivos/ids/1002183-480-480/GA02.jpg?v=1');
  assert.equal(urlImagen('https://redsport.vteximg.com.br/arquivos/ids/1002183-1000-1000/GA02.jpg', 96), 'https://redsport.vteximg.com.br/arquivos/ids/1002183-240-240/GA02.jpg');
});

test('Tiendanube: cambia el sufijo de tamaño a uno que existe', () => {
  assert.equal(urlImagen('https://acdn-us.mitiendanube.com/stores/1/products/a-480-0.webp', 96), 'https://acdn-us.mitiendanube.com/stores/1/products/a-240-0.webp');
  assert.equal(urlImagen('https://acdn-us.mitiendanube.com/stores/1/products/a-480-0.webp', 400), 'https://acdn-us.mitiendanube.com/stores/1/products/a-1024-0.webp');
});

test('PedidosYa (dhmedia): ancho, calidad y WebP', () => {
  const r = new URL(urlImagen('https://pedidosya.dhmedia.io/image/p/x.jpg?quality=90&width=1000', 170)!);
  assert.equal(r.searchParams.get('width'), '480');
  assert.equal(r.searchParams.get('quality'), '75');
  assert.equal(r.searchParams.get('webp'), '1');
});

test('servidor desconocido, vacío o URL inválida: queda igual', () => {
  assert.equal(urlImagen('https://otro.ejemplo/foto.jpg', 170), 'https://otro.ejemplo/foto.jpg');
  assert.equal(urlImagen(null, 170), null);
  assert.equal(urlImagen('no es url', 170), 'no es url');
});

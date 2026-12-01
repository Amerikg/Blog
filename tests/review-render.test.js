import assert from 'node:assert/strict';
import test from 'node:test';
import { renderReview, reviewImage } from '../src/utils/review-render.js';

test('renderiza Markdown y elimina HTML inseguro', () => {
  const html = renderReview('# Opinión\n\nTexto [seguro](https://example.com).\n\n<script>alert(1)</script><img src="javascript:alert(1)" onerror="alert(2)" alt="x">');
  assert.match(html, /<h1>Opinión<\/h1>/);
  assert.match(html, /href="https:\/\/example.com"/);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /javascript:/i);
  assert.doesNotMatch(html, /onerror/i);
});

test('acepta enlaces seguros e imágenes privadas guardadas con rutas válidas', () => {
  assert.deepEqual(reviewImage({ url: 'https://example.com/context.webp', alt: 'Contexto' }), {
    url: 'https://example.com/context.webp',
    alt: 'Contexto',
  });
  assert.deepEqual(reviewImage({
    path: 'covers/12345678-1234-1234-1234-123456789abc.png',
    alt: 'Contexto',
  }), {
    path: 'covers/12345678-1234-1234-1234-123456789abc.png',
    alt: 'Contexto',
  });
});

test('rechaza imágenes ambiguas, rutas inválidas y protocolos peligrosos', () => {
  assert.throws(() => reviewImage({ url: 'javascript:alert(1)', alt: 'X' }), /HTTP o HTTPS/);
  assert.throws(() => reviewImage({ url: 'https://example.com/a.jpg', path: 'covers/a.jpg', alt: 'X' }), /datos inválidos/);
  assert.throws(() => reviewImage({ path: '../secreto.jpg', alt: 'X' }), /ruta.*inválida/i);
});

test('mantiene juntos encabezados y listas en reseñas Markdown y del editor visual', () => {
  const markdown = renderReview('### Lo que más me gustó\n\n- Uno\n- Dos\n\n### Lo que menos me gustó\n\n- Tres');
  assert.match(markdown, /<h3>Lo que más me gustó<\/h3>\s*<ul>\s*<li>Uno<\/li>\s*<li>Dos<\/li>/);
  assert.match(markdown, /<h3>Lo que menos me gustó<\/h3>\s*<ul>\s*<li>Tres<\/li>/);
  const visual = renderReview('<div>\n<p><b>Negrita</b> <i>cursiva</i> ⭐</p><ol><li>Uno</li><li>Dos</li></ol><img src="javascript:alert(1)" onerror="alert(1)">\n</div>');
  assert.match(visual, /<b>Negrita<\/b> <i>cursiva<\/i> ⭐/);
  assert.match(visual, /<ol><li>Uno<\/li><li>Dos<\/li><\/ol>/);
  assert.doesNotMatch(visual, /javascript:|onerror/i);
});

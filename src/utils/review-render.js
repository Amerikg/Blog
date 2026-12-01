import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

export function renderReview(body) {
  if (typeof body !== 'string') throw new Error('El contenido de la reseña es inválido.');
  return sanitizeHtml(marked.parse(body), {
    allowedTags: ['p', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'span', 'strong', 'b', 'em', 'i', 'del', 's', 'blockquote', 'ul', 'ol', 'li', 'a', 'img', 'hr', 'pre', 'code'],
    allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'title', 'width', 'height'] },
    allowedSchemes: ['http', 'https'],
    allowProtocolRelative: false,
  });
}

export function reviewImage(image) {
  if (!image || typeof image !== 'object' || typeof image.alt !== 'string' ||
      Boolean(image.url) === Boolean(image.path)) throw new Error('Una imagen de la reseña tiene datos inválidos.');
  if (image.path) {
    if (typeof image.path !== 'string' || !/^covers\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(image.path)) {
      throw new Error('La ruta de una imagen de la reseña es inválida.');
    }
    return { path: image.path, alt: image.alt };
  }
  let url;
  try { url = new URL(image.url); } catch { throw new Error('La URL de una imagen de la reseña es inválida.'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('La URL de una imagen debe usar HTTP o HTTPS.');
  return { url: url.href, alt: image.alt };
}

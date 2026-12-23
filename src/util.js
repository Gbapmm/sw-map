/* Utilidades pequeñas que usa todo el proyecto. */

export const $ = (id) => document.getElementById(id);

export const TAU = Math.PI * 2;

/* El usuario pidió menos movimiento en su sistema: sin animaciones ni vuelos de cámara */
export const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Número pseudoaleatorio fijo (0–1) a partir de tres enteros. Lo mismo da siempre lo mismo, así cada
   planeta conserva su aspecto y las estrellas no cambian de sitio entre visitas. */
export function hash3(x, y, z) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/* "#rrggbb" → [r, g, b] entre 0 y 1 */
export const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/* Lienzo cuadrado fuera de pantalla */
export function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas;
}

/* Para comparar textos sin tildes ni mayúsculas */
export const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

/* Letra de columna de la cuadrícula: 0 → A */
export const columnLetter = (x) => String.fromCharCode(65 + Math.floor(x));

/* Carpeta raíz de la web. Se fija al cargar: cada idioma cuelga de su carpeta (/en/, /es/) y la URL cambia con él */
export const ROOT = new URL(document.documentElement.dataset.root || './', location.href).href;
/* URL completa de un archivo de public/ */
export const asset = (path) => new URL(path, ROOT).href;

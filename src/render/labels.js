/* Rótulos: texto con contorno, medida de textos y reparto del espacio para que ningún texto pise a otro.

   La pantalla se divide en celdas de 5 px. En cada fotograma se marca lo que ya está ocupado y cada
   rótulo busca un hueco libre antes de dibujarse. */
import { ctx, camera, viewport, TILT, toScreenX, toScreenY } from '../view/camera.js';
import { reducedMotion, TAU } from '../util.js';

export const TITLE_FONT = 'Cinzel,Georgia,serif';
const CELL = 5;

/** Textos, planetas, controles: lo que un rótulo no puede pisar */
export let occupied = new Uint8Array(1);
/** Trazado de las rutas: cada celda guarda el número de la ruta que pasa */
export let routeCells = occupied;
/** Puntos de los planetas pequeños: un rótulo puede pisar alguno */
export let dotCells = occupied;
let columns = 1;
let rows = 1;

/* Vacía las celdas al empezar un fotograma (y las redimensiona si cambió la pantalla) */
export function resetOccupancy() {
  columns = Math.ceil(viewport.width / CELL) + 1;
  rows = Math.ceil(viewport.height / CELL) + 1;
  if (occupied.length !== columns * rows) {
    occupied = new Uint8Array(columns * rows);
    routeCells = new Uint8Array(columns * rows);
    dotCells = new Uint8Array(columns * rows);
  } else {
    occupied.fill(0);
    routeCells.fill(0);
    dotCells.fill(0);
  }
}

const cellRange = (a, b, max) => [Math.max(0, (a / CELL) | 0), Math.min(max - 1, (b / CELL) | 0)];

/* Marca un rectángulo de la pantalla */
export function markArea(cells, x0, y0, x1, y1, value = 1) {
  if (x1 < 0 || y1 < 0) return;
  const [a, b] = cellRange(x0, x1, columns);
  const [c, d] = cellRange(y0, y1, rows);
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) cells[j * columns + i] = value;
}

/* Cuántas celdas del rectángulo están marcadas (suma de valores) */
export function countMarked(cells, x0, y0, x1, y1) {
  let n = 0;
  const [a, b] = cellRange(x0, x1, columns);
  const [c, d] = cellRange(y0, y1, rows);
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) n += cells[j * columns + i];
  return n;
}

/* Cuántas celdas del rectángulo cruza el trazado de otra ruta */
function otherRoutes(key, x0, y0, x1, y1) {
  let n = 0;
  const [a, b] = cellRange(x0, x1, columns);
  const [c, d] = cellRange(y0, y1, rows);
  for (let j = c; j <= d; j++)
    for (let i = a; i <= b; i++) {
      const v = routeCells[j * columns + i];
      if (v && v !== key) n++;
    }
  return n;
}

/* Ancho de un texto con una fuente. Se cachea cuando las fuentes ya han cargado */
const widths = {};
export function textWidth(text, font) {
  const key = font + text;
  if (widths[key]) return widths[key];
  ctx.font = font;
  const w = ctx.measureText(text).width;
  return document.fonts?.status === 'loaded' ? (widths[key] = w) : w;
}

/* Texto con un contorno oscuro, legible sobre cualquier fondo */
export function drawLabel(text, x, y, color) {
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0c1628d8';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/* ---------- Nombres de las rutas ----------
   El nombre va sobre el trazado, en un tramo recto con sitio libre a un lado. Si no cabe, en horizontal
   en el hueco libre más próximo, con una línea guía. Se intenta mantener el sitio del fotograma anterior
   para que no salte. */

/* Si no cabe sobre el trazado: nombre en horizontal con línea guía */
function drawRouteTag(route, font, width, length, pointAt) {
  const { width: W, height: H, headerBottom } = viewport;
  /* Valora un sitio: a distancia (dx, dy) del punto de la ruta en la fracción u. Devuelve null si no vale */
  const tryPlace = (u, dx, dy) => {
    const [a, b] = pointAt(u * length);
    const x = a + dx;
    const y = b + dy;
    if (
      a < 10 ||
      a > W - 24 ||
      b < headerBottom + 6 ||
      b > H - 24 ||
      x - width / 2 < 8 ||
      x + width / 2 > W - 24 ||
      y < headerBottom + 12 ||
      y > H - 48 ||
      countMarked(occupied, x - width / 2, y - 10, x + width / 2, y + 10) ||
      countMarked(dotCells, x - width / 2, y - 10, x + width / 2, y + 10)
    )
      return null;
    return {
      u,
      dx,
      dy,
      a,
      b,
      x,
      y,
      cost:
        Math.hypot(dx, dy) +
        otherRoutes(route.key, x - width / 2 - 14, y - 20, x + width / 2 + 14, y + 20) * 40 +
        countMarked(routeCells, x - width / 2, y - 9, x + width / 2, y + 9) * 3 +
        (1 - Math.max(u, 0.4)) * 30,
    };
  };
  let best = route.tag && tryPlace(route.tag.u, route.tag.dx, route.tag.dy);
  if (!best) {
    /* La búsqueda completa es cara: como mucho cada 8 fotogramas */
    if ((route.tagWait = (route.tagWait || 0) - 1) > 0) return;
    route.tagWait = 8;
    route.alpha = 0;
    for (let u = 0.02; u <= 1; u += 0.035)
      for (const dist of [20, 36, 56, 80, 110])
        for (let i = 0; i < 8; i++) {
          const cos = Math.cos((i * TAU) / 8);
          const sin = Math.sin((i * TAU) / 8);
          const spot = tryPlace(u, cos * dist + (Math.sign(Math.round(cos * 9)) * width) / 2, sin * dist);
          if (spot) {
            spot.cost += dist - Math.hypot(spot.dx, spot.dy);
            if (!best || spot.cost < best.cost) best = spot;
          }
        }
  }
  if (!best) {
    route.tag = null;
    return;
  }
  route.tag = best;
  route.alpha = Math.min(1, route.alpha + 0.06);
  ctx.save();
  ctx.globalAlpha *= reducedMotion ? 1 : route.alpha;
  ctx.strokeStyle = '#e2b45c90';
  ctx.lineWidth = 1;
  /* La línea guía llega al borde del texto más cercano a la ruta */
  const besideText = Math.abs(best.dx) < width / 2;
  const endX = besideText ? best.x : best.x - (Math.sign(best.dx) * width) / 2;
  const endY = besideText ? best.y - Math.sign(best.dy) * 10 : best.y;
  ctx.beginPath();
  ctx.moveTo(best.a, best.b);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.font = font;
  drawLabel(route.name, best.x, best.y, '#e2b45c');
  ctx.restore();
  markArea(occupied, best.x - width / 2, best.y - 11, best.x + width / 2, best.y + 11);
}

export function drawRouteName(route) {
  const { width: W, height: H, headerBottom } = viewport;
  const font = `600 ${W > 760 ? 15 : 13}px ${TITLE_FONT}`;
  const width = textWidth(route.name, font) + 10;
  const pts = route.points;
  const n = pts.length / 2;
  /* Distancia en pantalla acumulada hasta cada punto del trazado */
  const along = [0];
  for (let i = 1; i < n; i++)
    along.push(
      along[i - 1] +
        Math.hypot(
          (pts[i * 2] - pts[i * 2 - 2]) * camera.scale,
          (pts[i * 2 + 1] - pts[i * 2 - 1]) * camera.scale * TILT,
        ),
    );
  const length = along[n - 1];
  if (length < width) return;

  /* Punto de la pantalla a una distancia dada a lo largo del trazado */
  const pointAt = (d) => {
    let a = 0;
    let b = n - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      along[m] <= d ? (a = m) : (b = m);
    }
    const u = (d - along[a]) / (along[b] - along[a] || 1);
    return [
      toScreenX(pts[a * 2] + (pts[b * 2] - pts[a * 2]) * u),
      toScreenY(pts[a * 2 + 1] + (pts[b * 2 + 1] - pts[a * 2 + 1]) * u),
    ];
  };

  /* Valora poner el nombre centrado en la fracción u del trazado, a un lado (side = −1 o 1). null si no cabe */
  const tryPlace = (u, side) => {
    const d = u * length;
    if (d < width / 2 || d > length - width / 2) return null;
    const [ax, ay] = pointAt(d - width / 2);
    const [bx, by] = pointAt(d + width / 2);
    const [mx, my] = pointAt(d);
    /* El tramo tiene que ser casi recto */
    if (Math.hypot(bx - ax, by - ay) < width * 0.965) return null;
    let angle = Math.atan2(by - ay, bx - ax);
    if (angle > Math.PI / 2) angle -= Math.PI;
    if (angle <= -Math.PI / 2) angle += Math.PI;
    const nx = -Math.sin(angle) * side;
    const ny = Math.cos(angle) * side;
    const x = (ax + bx + mx) / 3 + nx * 14;
    const y = (ay + by + my) / 3 + ny * 14;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let crossings = 0;
    for (let k = -width / 2 + 5; k <= width / 2 - 5; k += 9) {
      const px = x + cos * k;
      const py = y + sin * k;
      if (
        px < 14 ||
        px > W - 22 ||
        py < headerBottom + 8 ||
        py > H - 26 ||
        countMarked(occupied, px - 9, py - 9, px + 9, py + 9) ||
        countMarked(dotCells, px - 9, py - 9, px + 9, py + 9)
      )
        return null;
      crossings += otherRoutes(route.key, px - 9, py - 9, px + 9, py + 9);
    }
    /* Mejor cerca del centro de la vista y sin cruzar otras rutas */
    return { x, y, angle, u, side, cost: Math.hypot(x - viewport.centerX, y - viewport.centerY) + crossings * 14 };
  };

  let best = route.labelAt !== null && tryPlace(route.labelAt, route.labelSide);
  if (best && best.cost > 9e3) best = null;
  /* Búsqueda completa; si se está usando la línea guía, solo cada 12 fotogramas */
  if (!best && !(route.tag && (route.retries = (route.retries || 0) + 1) % 12)) {
    const step = Math.max(16 / length, 1 / 260);
    for (let u = width / 2 / length; u < 1; u += step)
      for (const side of [-1, 1]) {
        const spot = tryPlace(u, side);
        if (spot && (!best || spot.cost < best.cost)) best = spot;
      }
    if (best) route.alpha = 0;
  }
  if (!best) {
    route.labelAt = null;
    return drawRouteTag(route, font, width, length, pointAt);
  }
  route.tag = null;
  route.labelAt = best.u;
  route.labelSide = best.side;
  route.alpha = Math.min(1, route.alpha + 0.06);
  ctx.save();
  ctx.globalAlpha *= reducedMotion ? 1 : route.alpha;
  ctx.translate(best.x, best.y);
  ctx.rotate(best.angle);
  ctx.font = font;
  drawLabel(route.name, 0, 0, '#e2b45c');
  ctx.restore();
  for (let k = -width / 2; k <= width / 2; k += 8) {
    const x = best.x + Math.cos(best.angle) * k;
    const y = best.y + Math.sin(best.angle) * k;
    markArea(occupied, x - 8, y - 8, x + 8, y + 8);
  }
}

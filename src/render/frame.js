/* Dibujo de un fotograma completo, capa a capa, de atrás adelante:
   fondo → cuadrícula → control político o regiones → nebulosas → rutas → planetas → rótulos → planeta ampliado. */
import { REGIONS } from '../data/index.js';
import { places, placeById, placesTopToBottom, placesByRank, RINGS } from '../world/places.js';
import { mainRoutes, minorRoutes } from '../world/routes.js';
import { isShown, isRubble } from '../world/factions.js';
import { state } from '../state.js';
import {
  ctx,
  camera,
  viewport,
  motion,
  TILT,
  toScreenX,
  toScreenY,
  toMapX,
  toMapY,
  screenPos,
  placeRadius,
} from '../view/camera.js';
import { glCanvas, webglReady, nebulaReady, clearWebGL, drawGlobe, drawNebulaGas } from './webgl.js';
import { drawBackground, glowSprite } from './background.js';
import { drawShip } from './ships.js';
import {
  TITLE_FONT,
  occupied,
  routeCells,
  dotCells,
  resetOccupancy,
  markArea,
  countMarked,
  textWidth,
  drawLabel,
  drawRouteName,
} from './labels.js';
import { t as tr, locale } from '../i18n/index.js';
import { $, makeCanvas, hash3, reducedMotion, TAU } from '../util.js';

const BODY_FONT = '"EB Garamond",serif';
const GOLD = '#d29c38';
/* Por debajo de este radio un planeta es un punto de luz; por encima, un globo */
const DOT_RADIUS = 3.6;

/* Tamaño máximo (px) de un globo ampliado. Baja si el equipo no llega a dibujarlo con fluidez */
const quality = { globeMax: 420, frameTime: 0.016 };

export function adaptQuality(dt) {
  if (state.focused && !motion.flight && webglReady) {
    quality.frameTime = quality.frameTime * 0.95 + dt * 0.05;
    if (quality.frameTime > 0.03 && quality.globeMax > 200) {
      quality.globeMax *= 0.85;
      quality.frameTime = 0.016;
    }
  } else quality.frameTime = 0.016;
}

/* Rótulos de la cuadrícula: 1 = en el contorno, 0 = en las casillas. Se funde entre ambos */
let gridLabelsOutside = 1;
/* Gas de cada nebulosa, ya dibujado: se reutiliza y se va renovando */
const nebulaImages = {};

/* Copia el lienzo WebGL sobre el mapa (en píxeles físicos) */
function blitWebGL() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(glCanvas, 0, 0);
  ctx.setTransform(viewport.pixelRatio, 0, 0, viewport.pixelRatio, 0, 0);
}

export function drawFrame(t) {
  drawBackground(t);
  /* Al ampliar un planeta, el mapa se apaga */
  let focus = 0;
  for (const p of places) focus = Math.max(focus, p.focus || 0);
  const mapAlpha = 1 - Math.min(1, focus * 1.6);
  if (focus > 0) {
    ctx.globalAlpha = focus * 0.42;
    ctx.fillStyle = '#0c1628';
    ctx.fillRect(0, 0, viewport.width, viewport.height);
  }
  ctx.globalAlpha = mapAlpha;
  if (mapAlpha > 0.01) drawMap(t, mapAlpha);
  ctx.globalAlpha = 1;
  drawFocusedPlaces(t);
}

/* ---------- El mapa ---------- */

function drawMap(t, alpha) {
  const W = viewport.width;
  if (state.layers.grid) drawGrid(alpha);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = alpha;

  resetOccupancy();
  markArea(occupied, 0, 0, W, viewport.headerBottom + 10);
  for (const box of viewport.overlays) markArea(occupied, box.left - 6, box.top - 6, box.right + 6, box.bottom + 6);

  if (state.layers.grid) drawGridLabels(alpha);
  const drawScaleBar = reserveScaleBar();
  drawInfluence(alpha);
  if (state.layers.nebulae) drawNebulae(t, alpha);
  ctx.globalAlpha = alpha;
  if (state.layers.routes) drawRoutes(alpha);
  ctx.globalAlpha = alpha;
  drawPlaces(t, alpha);
  drawSelection();
  drawPlaceLabels();
  drawScaleBar();
}

/* Cuadrícula: se difumina hacia el borde de la galaxia y se subdivide al acercarse */
function drawGrid(alpha) {
  const { width: W, height: H } = viewport;
  const s = camera.scale;
  const gradient = ctx.createRadialGradient(
    toScreenX(11.5),
    toScreenY(11.5),
    0,
    toScreenX(11.5),
    toScreenY(11.5),
    14 * s,
  );
  gradient.addColorStop(0, '#cdb47e');
  gradient.addColorStop(0.6, '#cdb47e');
  gradient.addColorStop(1, '#cdb47e00');
  ctx.strokeStyle = gradient;
  /* Líneas cada `step` casillas, entre las columnas C–U y las filas 1–21 */
  const lines = (step, lineAlpha, lineWidth) => {
    if (lineAlpha <= 0.004) return;
    ctx.globalAlpha = alpha * lineAlpha;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    const firstX = Math.max(2, Math.ceil(toMapX(0) / step) * step);
    const lastX = Math.min(21, toMapX(W));
    const firstY = Math.max(1, Math.ceil(toMapY(0) / step) * step);
    const lastY = Math.min(22, toMapY(H));
    const top = Math.max(0, toScreenY(1));
    const bottom = Math.min(H, toScreenY(22));
    const left = Math.max(0, toScreenX(2));
    const right = Math.min(W, toScreenX(21));
    for (let i = firstX; i <= lastX + 1e-6; i += step) {
      ctx.moveTo(toScreenX(i), top);
      ctx.lineTo(toScreenX(i), bottom);
    }
    for (let j = firstY; j <= lastY + 1e-6; j += step) {
      ctx.moveTo(left, toScreenY(j));
      ctx.lineTo(right, toScreenY(j));
    }
    ctx.stroke();
  };
  lines(1, 0.17, 0.7);
  lines(0.2, Math.min(0.085, (s - 150) / 2600), 0.6);
  lines(0.04, Math.min(0.07, (s - 520) / 4500), 0.5);
}

/* Letras y números de la cuadrícula, siempre unidos a ella: en su contorno si se ve entera; si no, en la esquina de cada casilla */
function drawGridLabels(alpha) {
  const { width: W, headerBottom } = viewport;
  const s = camera.scale;
  const top = toScreenY(1) - 10;
  const right = toScreenX(21) + 13;
  const left = toScreenX(2) - 13;
  const rightFree = right < W - 10 && !countMarked(occupied, right - 8, toScreenY(6), right + 8, toScreenY(10));
  const outside = s < 40 || (top > headerBottom + 6 && (rightFree || left > 58));
  gridLabelsOutside += ((outside ? 1 : 0) - gridLabelsOutside) * (reducedMotion ? 1 : 0.16);
  ctx.fillStyle = '#d8c08a';
  if (gridLabelsOutside > 0.02) {
    ctx.globalAlpha = alpha * gridLabelsOutside * 0.8;
    ctx.font = `500 ${s < 30 ? 10 : 13}px ${TITLE_FONT}`;
    const numbersX = rightFree || left <= 58 ? right : left;
    const placed = [];
    if (top > headerBottom + 2)
      for (let i = 2; i < 21; i++) {
        const x = toScreenX(i + 0.5);
        ctx.fillText(String.fromCharCode(65 + i), x, top);
        if (gridLabelsOutside > 0.5) markArea(occupied, x - 7, top - 6, x + 7, top + 6);
      }
    for (let j = 1; j < 22; j++) {
      const y = toScreenY(j + 0.5);
      if (y > headerBottom + 8 && !countMarked(occupied, numbersX - 8, y - 6, numbersX + 8, y + 6)) {
        ctx.fillText(j, numbersX, y);
        if (gridLabelsOutside > 0.5) placed.push(y);
      }
    }
    for (const y of placed) markArea(occupied, numbersX - 9, y - 6, numbersX + 9, y + 6);
  }
  ctx.globalAlpha = alpha;
}

/* Escala abajo a la derecha: una casilla del mapa oficial son 5000 años luz. Reserva su sitio ya
   (para que nada lo pise) y devuelve la función que la dibuja al final */
function reserveScaleBar() {
  const { width: W, height: H } = viewport;
  const s = camera.scale;
  const lightYears = (5000 / s) * 96;
  const magnitude = 10 ** Math.floor(Math.log10(lightYears));
  const value = [5, 2, 1].find((k) => k * magnitude <= lightYears) * magnitude;
  const length = (value / 5000) * s;
  const x = W - (W < 601 ? 12 : 30);
  const y = H - 30;
  const boxWidth = Math.max(length, 82);
  markArea(occupied, x - boxWidth - 6, y - 24, x + 6, y + 4);
  return () => {
    ctx.strokeStyle = '#d8c08a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - length, y - 5);
    ctx.lineTo(x - length, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y - 5);
    ctx.stroke();
    ctx.font = `500 ${W < 601 ? 12 : 14}px ${BODY_FONT}`;
    ctx.textAlign = 'right';
    drawLabel(value.toLocaleString(locale) + ' ' + tr('lightYears'), x, y - 13, '#d8c08a');
    ctx.textAlign = 'center';
  };
}

/* Influencia política o región: una mancha de color bajo cada planeta */
function drawInfluence(alpha) {
  const { width: W, height: H } = viewport;
  const s = camera.scale;
  const byRegion = state.layers.region;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * (byRegion ? 0.085 : 0.27 * Math.max(0.35, 1 - s / 900));
  for (const p of places) {
    if (p.isShip || p.isNebula) continue;
    const color = byRegion ? REGIONS[p.region].color : p.factionColor;
    if (!color) continue;
    const r = Math.min(1.05 * s, 420);
    const x = toScreenX(p.x);
    const y = toScreenY(p.y);
    if (x < -r || x > W + r || y < -r || y > H + r) continue;
    ctx.drawImage(glowSprite(color), x - r, y - r * TILT, r * 2, r * 2 * TILT);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* Nebulosas: bajo las rutas y los planetas */
function drawNebulae(t, alpha) {
  const { width: W, height: H, pixelRatio } = viewport;
  const inView = places.filter((p) => {
    if (!p.isNebula || p.focus > 0.01) return false;
    const r = (p.nebulaRadius = camera.scale * 0.46 * p.nebulaSize);
    const x = toScreenX(p.x);
    const y = toScreenY(p.y);
    return x > -r && x < W + r && y > -r && y < H + r;
  });
  /* El gas es caro de dibujar: cada fotograma se renueva solo la nebulosa que lleva más tiempo sin
     cambiar (al principio, las que falten) y las demás reutilizan su imagen */
  if (nebulaReady && webglReady && inView.length) {
    const oldest = inView.reduce((a, b) => ((b.nebulaDrawnAt || 0) < (a.nebulaDrawnAt || 0) ? b : a));
    const tooSmall = nebulaImages[oldest.id]?.width < Math.min(560, oldest.nebulaRadius * pixelRatio * 1.4);
    if (!reducedMotion || !oldest.nebulaDrawnAt || tooSmall) {
      const half = Math.round(Math.min(280, Math.max(70, oldest.nebulaRadius * pixelRatio)));
      let image = nebulaImages[oldest.id];
      if (!image) image = nebulaImages[oldest.id] = makeCanvas(half * 2);
      else if (image.width !== half * 2) image.width = image.height = half * 2;
      const c = image.getContext('2d');
      drawNebulaGas(oldest, half, t);
      c.clearRect(0, 0, half * 2, half * 2);
      c.drawImage(glCanvas, 0, 0, half * 2, half * 2, 0, 0, half * 2, half * 2);
      oldest.nebulaDrawnAt = t;
    }
  }
  for (const p of inView) {
    const r = p.nebulaRadius;
    const image = nebulaImages[p.id] || (nebulaReady && webglReady ? null : glowSprite(p.nebulaColors[0]));
    if (!image) continue;
    ctx.globalAlpha = alpha * (p.id === state.selected || p.id === state.hovered ? 1 : 0.88);
    ctx.drawImage(image, toScreenX(p.x) - r, toScreenY(p.y) - r, r * 2, r * 2);
  }
}

/* Trazado de una ruta en coordenadas del mapa */
function tracePath(points) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) {
    if (i) ctx.lineTo(toScreenX(points[i]), toScreenY(points[i + 1]));
    else ctx.moveTo(toScreenX(points[0]), toScreenY(points[1]));
  }
}

function drawRoutes(alpha) {
  const { width: W, height: H } = viewport;
  const far = Math.min(1, Math.max(0, (camera.scale - 45) / 80));
  ctx.lineJoin = 'round';
  /* Secundarias: finas, más visibles al acercarse */
  ctx.strokeStyle = '#c3cfe4';
  ctx.lineWidth = 0.8;
  ctx.globalAlpha = alpha * (0.07 + 0.2 * far);
  for (const points of minorRoutes) {
    tracePath(points);
    ctx.stroke();
  }
  /* Principales: doradas, con un resplandor ancho debajo */
  ctx.strokeStyle = '#d9a441';
  for (const route of mainRoutes) {
    tracePath(route.points);
    ctx.globalAlpha = alpha * 0.13;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.8;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    for (let i = 0; i < route.points.length; i += 2) {
      const x = toScreenX(route.points[i]);
      const y = toScreenY(route.points[i + 1]);
      if (x > 0 && x < W && y > 0 && y < H) markArea(routeCells, x - 2, y - 2, x + 2, y + 2, route.key);
    }
  }
}

/* Escombros de un planeta destruido: rocas girando despacio */
function drawDebris(x, y, r, t) {
  for (let i = 0; i < 70; i++) {
    const angle = hash3(i, 1, 1) * TAU + (reducedMotion ? 0 : t * (0.00003 + hash3(i, 6, 1) * 0.00005));
    const dist = Math.sqrt(hash3(i, 2, 1)) * r * 1.25;
    const size = r * (0.025 + hash3(i, 3, 1) ** 3 * 0.2);
    const px = x + Math.cos(angle) * dist;
    const py = y + Math.sin(angle) * dist * 0.55;
    const turn = angle * 3;
    ctx.fillStyle = ['#9a8d7e', '#5a5048', '#c2b4a0'][i % 3];
    ctx.beginPath();
    for (let k = 0; k < 6; k++)
      ctx.lineTo(
        px + Math.cos(k * 1.05 + turn) * size * (0.7 + hash3(i, k, 4) * 0.5),
        py + Math.sin(k * 1.05 + turn) * size * (0.7 + hash3(i, k, 5) * 0.5),
      );
    ctx.fill();
  }
}

/* Globo plano, si no hay WebGL */
function drawFlatGlobe(p, x, y, r) {
  const gradient = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  gradient.addColorStop(0, p.color);
  gradient.addColorStop(1, '#05080f');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/* Planetas, nave y puntos de luz. Marca en cada lugar si se ve (p.visible) y dónde (p.screen) */
function drawPlaces(t, alpha) {
  const { width: W, height: H, pixelRatio } = viewport;
  const visible = [];
  const globes = [];
  for (const p of placesTopToBottom) {
    const pos = screenPos(p);
    const r = placeRadius(p);
    p.screen = pos;
    p.visible =
      pos.x > -r * 2 &&
      pos.x < W + r * 2 &&
      pos.y > -r * 2 &&
      pos.y < H + r * 2 &&
      !(p.focus > 0.01) &&
      isShown(p) &&
      !(p.isShip && camera.scale < 170);
    if (!p.visible) continue;
    visible.push(p);
    if (p.isNebula) continue;
    markArea(r < DOT_RADIUS ? dotCells : occupied, pos.x - r - 1, pos.y - r - 1, pos.x + r + 1, pos.y + r + 1);
    if (r >= DOT_RADIUS && !p.isShip) globes.push(p);
  }

  /* Resplandor alrededor de cada planeta */
  ctx.globalCompositeOperation = 'lighter';
  for (const p of visible) {
    if (p.isShip || p.isNebula) continue;
    const r = placeRadius(p);
    const glow = r < DOT_RADIUS ? r * 3.4 : r * 2.1;
    ctx.globalAlpha = alpha * (r < DOT_RADIUS ? 0.95 : 0.55);
    ctx.drawImage(glowSprite(p.tint || p.color), p.screen.x - glow, p.screen.y - glow, glow * 2, glow * 2);
  }
  ctx.globalCompositeOperation = 'source-over';

  /* De lejos: un punto de color con un brillo blanco */
  ctx.globalAlpha = alpha;
  for (const p of visible) {
    const r = placeRadius(p);
    if (r >= DOT_RADIUS || p.isNebula) continue;
    ctx.fillStyle = p.tint || p.color;
    ctx.beginPath();
    ctx.arc(p.screen.x, p.screen.y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(p.screen.x - r * 0.15, p.screen.y - r * 0.15, r * 0.5, 0, TAU);
    ctx.fill();
  }

  /* De cerca: globos en WebGL, todos de una vez */
  const realGlobes = globes.filter((p) => !isRubble(p));
  if (webglReady && realGlobes.length) {
    clearWebGL();
    for (const p of realGlobes)
      drawGlobe(p, p.screen.x * pixelRatio, p.screen.y * pixelRatio, placeRadius(p) * pixelRatio, t);
    ctx.globalAlpha = alpha;
    blitWebGL();
  }
  ctx.globalAlpha = alpha;
  for (const p of globes) {
    if (isRubble(p)) drawDebris(p.screen.x, p.screen.y, placeRadius(p), t);
    else if (!webglReady) drawFlatGlobe(p, p.screen.x, p.screen.y, placeRadius(p));
  }

  for (const p of visible) if (p.isShip) drawShip(p, p.screen.x, p.screen.y, placeRadius(p) * 1.15, t);
}

/* Corchetes dorados alrededor del seleccionado y del que está bajo el ratón */
function drawSelection() {
  for (const id of new Set([state.selected, state.hovered])) {
    const p = placeById[id];
    if (!p?.visible) continue;
    const r = placeRadius(p);
    const k = r * (RINGS[id] && r > 4 ? 1.62 : 1.2) + 6;
    const { x, y } = p.screen;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = id === state.selected ? 2.4 : 1.4;
    for (const side of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(x + (side ? -2 : 2), y, k, side - 1.2, side + 1.2);
      ctx.stroke();
    }
    markArea(occupied, x - k, y - k, x + k, y + k);
  }
}

/* Coloca y dibuja el nombre de un lugar en el primer sitio libre de alrededor. Si no hay ninguno, no se rotula
   (salvo el seleccionado o el que está bajo el ratón, que van en el menos malo) */
function placeLabel(p) {
  const { width: W } = viewport;
  const isSelected = p.id === state.selected;
  const highlighted = isSelected || p.id === state.hovered;
  const fontSize =
    (p.tier === 0 ? (camera.scale > 140 ? 17 : 15) : p.tier === 1 ? 14 : 13) +
    (highlighted ? 2 : 0) -
    (W < 761 ? 1 : 0);
  const font = `${p.tier === 2 && !highlighted ? 500 : 600} ${fontSize}px ${TITLE_FONT}`;
  const halfWidth = textWidth(p.name, font) / 2 + 3;
  const r = placeRadius(p) + (highlighted ? 7 : 0);
  const halfHeight = fontSize * 0.55;
  const { x: px, y: py } = p.screen;
  /* Sitios posibles respecto al planeta: debajo, derecha, izquierda, encima y las cuatro diagonales */
  const slots = [
    [0, r + halfHeight + 7],
    [r + halfWidth + 6, 0],
    [-r - halfWidth - 6, 0],
    [0, -r - halfHeight - 7],
    [r + halfWidth + 4, -halfHeight - r],
    [-r - halfWidth - 4, -halfHeight - r],
    [r + halfWidth + 4, halfHeight + r],
    [-r - halfWidth - 4, halfHeight + r],
  ];
  /* Un gran mundo puede tapar algunos puntos pequeños */
  const dotsAllowed = p.tier === 0 ? 7 : 1;
  /* El seleccionado reserva además sitio para el aviso «toca de nuevo» */
  const reserveWidth = isSelected ? Math.max(halfWidth, 96) : halfWidth;
  /* ¿Cabe en el sitio i? avoidRoutes: además sin pisar rutas */
  const fits = (i, avoidRoutes) => {
    if (p.isNebula) slots[0] = [0, 0];
    const x = px + slots[i][0];
    const y = py + slots[i][1];
    if (
      avoidRoutes &&
      countMarked(
        routeCells,
        x - reserveWidth,
        y - halfHeight - (isSelected && i === 3 ? 20 : 0),
        x + reserveWidth,
        y + halfHeight + (isSelected && i !== 3 ? 20 : 0),
      )
    )
      return null;
    if (x - halfWidth < 4 || x + halfWidth > W - 20) return null;
    const blocked = isSelected
      ? countMarked(
          occupied,
          x - reserveWidth,
          y - halfHeight - (i === 3 ? 20 : 0),
          x + reserveWidth,
          y + halfHeight + (i === 3 ? 0 : 20),
        )
      : countMarked(occupied, x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight);
    if (blocked || countMarked(dotCells, x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight) > dotsAllowed)
      return null;
    return [x, y];
  };
  /* Primero el sitio del fotograma anterior, para que no salte; luego los demás. Primero sin pisar rutas */
  let slot = p.labelSlot ?? 0;
  let at = fits(slot, true);
  for (const avoidRoutes of [true, false]) {
    if (!at) at = fits((slot = p.labelSlot ?? 0), avoidRoutes);
    if (!at) for (slot = 0; slot < 8 && !(at = fits(slot, avoidRoutes)); slot++);
    if (at) break;
  }
  if (!at && highlighted) {
    /* El menos malo, contando también sitios más alejados */
    let leastBad = 1e9;
    const farther = [24, 44, 64].flatMap((e) => [
      [0, r + halfHeight + 7 + e],
      [halfWidth * 0.6, r + halfHeight + 7 + e],
      [-halfWidth * 0.6, r + halfHeight + 7 + e],
      [0, -r - halfHeight - 27 - e],
    ]);
    [...slots, ...farther].forEach(([dx, dy], k) => {
      const x = px + dx;
      const y = py + dy;
      const above = k === 3;
      const extra = isSelected ? 20 : 0;
      const badness =
        (x - reserveWidth < 4 || x + reserveWidth > W - 20 ? 500 : 0) +
        countMarked(
          occupied,
          x - reserveWidth,
          y - halfHeight - (above ? extra : 0),
          x + reserveWidth,
          y + halfHeight + (above ? 0 : extra),
        ) +
        k * 0.1;
      if (badness < leastBad) {
        leastBad = badness;
        slot = k < 8 ? k : 0;
        at = [x, y];
      }
    });
  }
  if (!at) return;
  p.labelSlot = slot;
  ctx.font = font;
  markArea(occupied, at[0] - halfWidth, at[1] - halfHeight, at[0] + halfWidth, at[1] + halfHeight);
  let color = p.tier === 0 ? '#f6ead0' : p.tier === 1 ? '#e3d6b8' : '#b9b19c';
  if (p.isShip) color = '#dcc3f5';
  if (p.isNebula) color = p.nebulaColors[2];
  if (highlighted) color = '#ffd98a';
  drawLabel(p.name, at[0], at[1], color);

  /* Bajo el seleccionado: «Toca de nuevo para acercarte» */
  if (isSelected && !motion.goal) {
    const y = slot === 3 ? at[1] - halfHeight - 11 : at[1] + halfHeight + 10;
    const x = at[0];
    const hintFont = `500 16px ${BODY_FONT}`;
    const half = textWidth(tr('tapAgain'), hintFont) / 2;
    ctx.font = hintFont;
    markArea(occupied, x - half, y - 9, x + half, y + 9);
    drawLabel(tr('tapAgain'), x, y, '#f3e6c8');
  }
}

/* Dónde se rotula cada región con la capa de regiones: un punto dentro de su zona donde predominan sus sistemas.
   El Borde Exterior, que rodea a todas, lleva dos rótulos */
const REGION_LABELS = [
  ['D', 11.2, 11.1],
  ['N', 12.1, 10.3],
  ['C', 10.5, 13.8],
  ['I', 14.1, 10],
  ['X', 11.7, 16],
  ['M', 15.7, 8.4],
  ['E', 14, 6.6],
  ['E', 14.2, 19.4],
  ['H', 18.3, 11.7],
  ['W', 8.8, 4.4],
  ['U', 5.5, 10.3],
];
/* Textos, por orden de importancia: lo seleccionado, los grandes mundos, las rutas y luego el resto según el zoom.
   Con la capa de nombres apagada solo se rotula lo seleccionado o lo que está bajo el ratón: así se descubren */
function drawPlaceLabels() {
  const { width: W } = viewport;
  const s = camera.scale;
  for (const id of new Set([state.selected, state.hovered])) if (placeById[id]?.visible) placeLabel(placeById[id]);

  if (state.layers.region)
    for (const [key, mapX, mapY] of REGION_LABELS) {
      const font = `600 15px ${TITLE_FONT}`;
      const { name, color } = REGIONS[key];
      const half = textWidth(name, font) / 2 + 4;
      const x = toScreenX(mapX);
      const y = toScreenY(mapY);
      if (x - half < 4 || x + half > W - 20 || countMarked(occupied, x - half, y - 9, x + half, y + 9)) continue;
      ctx.font = font;
      drawLabel(name, x, y, color);
      markArea(occupied, x - half, y - 10, x + half, y + 10);
    }

  const rest = placesByRank.filter((p) => p.visible && p.id !== state.selected && p.id !== state.hovered);
  const names = state.layers.labels;
  if (names) for (const p of rest) if (p.tier === 0) placeLabel(p);
  if (state.layers.routes) for (const route of mainRoutes) drawRouteName(route);
  if (names && s > 50) for (const p of rest) if (p.tier === 1) placeLabel(p);
  if (names && s > 105) for (const p of rest) if (p.tier === 2) placeLabel(p);
}

/* ---------- Planeta ampliado ----------
   Crece desde su punto hasta el centro de la vista, con unos corchetes grandes y, en pantalla ancha,
   una línea hasta la ficha */
function drawFocusedPlaces(t) {
  const { width: W, height: H, pixelRatio, focusRadius } = viewport;
  for (const p of places) {
    if (!(p.focus > 0.01)) continue;
    const k = p.focus * p.focus * (3 - 2 * p.focus);
    const pos = screenPos(p);
    const startRadius = p.isNebula ? Math.min(focusRadius * 1.12, camera.scale * 0.46 * p.nebulaSize) : placeRadius(p);
    const endRadius = focusRadius * (RINGS[p.id] ? 0.76 : p.isNebula ? 1.12 : 1);
    const r = startRadius + (endRadius - startRadius) * k;
    if (pos.x < -r * 2 || pos.x > W + r * 2 || pos.y < -r * 2 || pos.y > H + r * 2) continue;

    const bracket = focusRadius * 1.2 + 10;
    ctx.globalAlpha = k;
    ctx.strokeStyle = GOLD;
    for (const side of [0, Math.PI]) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pos.x + (side ? -5 : 5), pos.y, bracket, side - 1.12, side + 1.12);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pos.x + (side ? -5 : 5), pos.y, bracket + 8, side - 0.95, side + 0.95);
      ctx.stroke();
    }
    if (W > 760 && state.focused === p.id && k > 0.9) {
      ctx.globalAlpha = (k - 0.9) * 10;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pos.x + bracket + 13, pos.y);
      ctx.lineTo($('card').offsetLeft, pos.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    if (p.isShip) drawShip(p, pos.x, pos.y, r * 1.1, t);
    else if (p.isNebula) {
      if (nebulaReady && webglReady) {
        const gasRadius = Math.min(
          r * pixelRatio,
          quality.globeMax * 0.8,
          Math.min(glCanvas.width, glCanvas.height) / 2 - 1,
        );
        const half = drawNebulaGas(p, gasRadius, t);
        const w = (half * r) / gasRadius;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(glCanvas, 0, 0, half * 2, half * 2, pos.x - w, pos.y - w, w * 2, w * 2);
      } else ctx.drawImage(glowSprite(p.nebulaColors[0]), pos.x - r, pos.y - r, r * 2, r * 2);
    } else if (isRubble(p)) drawDebris(pos.x, pos.y, r, t);
    else if (webglReady) {
      /* Se dibuja a una resolución limitada (quality.globeMax) y se amplía al copiarlo */
      const margin = RINGS[p.id] ? 1.62 : 1.4;
      const globeRadius = Math.min(
        r * pixelRatio,
        quality.globeMax,
        Math.min(glCanvas.width, glCanvas.height) / 2 / margin - 1,
      );
      const half = Math.ceil(globeRadius * margin);
      clearWebGL();
      drawGlobe(p, half, half, globeRadius, t);
      const w = (half * r) / globeRadius;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(glCanvas, 0, 0, half * 2, half * 2, pos.x - w, pos.y - w, w * 2, w * 2);
    } else drawFlatGlobe(p, pos.x, pos.y, r);
  }
}

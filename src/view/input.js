/* Ratón, dedos y teclado sobre el mapa.
   - Arrastrar mueve el mapa; con un planeta abierto, lo gira. Dos dedos o la rueda, zoom.
   - Un toque selecciona; un segundo toque (o doble toque) entra en el planeta. Un toque en el vacío quita la selección. */
import { places, placeById } from '../world/places.js';
import { state } from '../state.js';
import { $ } from '../util.js';
import { selectPlace, enterPlace, dismiss } from '../ui/navigation.js';
import { canvas, camera, viewport, motion, TILT, clampCamera, zoomAt, placeRadius } from './camera.js';

/* Punteros pulsados ahora mismo, por id */
const pointers = new Map();
/* Cuánto se ha movido el puntero desde que se pulsó (99 con dos dedos: ya no es un toque) */
let moved = 0;
let pinchDistance = 0;
let pressedAt;
/* Último toque, para reconocer el doble toque aunque el primero no diera en el planeta exacto */
let lastTapTime = 0;
let lastTapId = null;

const pointOf = (e) => ({ x: e.clientX, y: e.clientY });

/* Lugar visible más cercano a un punto de la pantalla, a menos de maxDistance píxeles de su borde.
   De lejos, los mundos menores cuentan como algo más lejos, para que sea fácil acertar a los grandes */
function placeAt(point, maxDistance) {
  let nearest = null;
  let best = maxDistance;
  for (const p of places) {
    if (!p.visible) continue;
    const d = Math.hypot(p.screen.x - point.x, p.screen.y - point.y);
    const score = p.isNebula
      ? d < placeRadius(p) * 1.6
        ? maxDistance - 0.01
        : 99
      : d - placeRadius(p) + (camera.scale < 125 ? p.tier * 3 : 0);
    if (score < best) {
      best = score;
      nearest = p.id;
    }
  }
  return nearest;
}

function onPointerDown(e) {
  canvas.setPointerCapture(e.pointerId);
  const point = pointOf(e);
  pointers.set(e.pointerId, point);
  if (performance.now() > motion.lockUntil) motion.goal = null;
  if (pointers.size === 1) {
    moved = 0;
    pressedAt = point;
  } else {
    moved = 99;
    const [a, b] = [...pointers.values()];
    pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
  }
}

function onPointerMove(e) {
  const point = pointOf(e);
  const previous = pointers.get(e.pointerId);
  if (!previous) {
    /* Sin pulsar: resalta lo que hay bajo el ratón */
    if (state.focused) {
      canvas.style.cursor = 'grab';
      return;
    }
    state.hovered = placeAt(point, 8);
    canvas.style.cursor = state.hovered ? 'pointer' : 'grab';
    return;
  }
  moved = Math.max(moved, Math.hypot(point.x - pressedAt.x, point.y - pressedAt.y));
  pointers.set(e.pointerId, point);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDistance) zoomAt(distance / pinchDistance, (a.x + b.x) / 2, (a.y + b.y) / 2);
    pinchDistance = distance;
  } else if (state.focused) {
    const p = placeById[state.focused];
    p.spinOffset = (p.spinOffset || 0) - (point.x - previous.x) / viewport.focusRadius;
  } else if (moved > 5 && performance.now() > motion.lockUntil) {
    camera.x -= (point.x - previous.x) / camera.scale;
    camera.y -= (point.y - previous.y) / (camera.scale * TILT);
    clampCamera();
  }
}

function onPointerUp(e) {
  if (!pointers.delete(e.pointerId) || pointers.size || moved > 7 || e.type !== 'pointerup') return;
  if (state.focused) return;
  const now = performance.now();
  let id = placeAt(pointOf(e), 15);
  if (now - lastTapTime < 420 && lastTapId) id = lastTapId;
  if (id && id === state.selected) enterPlace(id);
  else if (id) {
    selectPlace(id);
    lastTapTime = now;
    lastTapId = id;
  } else dismiss();
}

/* Teclado con el mapa enfocado: flechas para desplazar (o girar el planeta abierto), + y − para el zoom, Intro para entrar */
function onKeyDown(e) {
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (arrow && state.focused) {
    e.preventDefault();
    const p = placeById[state.focused];
    p.spinOffset = (p.spinOffset || 0) - arrow[0] * 0.15;
  } else if (arrow) {
    e.preventDefault();
    motion.goal = null;
    camera.x += (arrow[0] * 40) / camera.scale;
    camera.y += (arrow[1] * 60) / camera.scale;
    clampCamera();
  } else if (e.key === '+') zoomAt(1.25);
  else if (e.key === '-') zoomAt(0.8);
  else if (e.key === 'Enter' && state.selected && !state.focused) enterPlace(state.selected);
}

export function initInput() {
  canvas.onpointerdown = onPointerDown;
  canvas.onpointermove = onPointerMove;
  canvas.onpointerup = canvas.onpointercancel = onPointerUp;
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY);
    },
    { passive: false },
  );
  canvas.onkeydown = onKeyDown;
  $('zin').onclick = () => zoomAt(1.35);
  $('zout').onclick = () => zoomAt(1 / 1.35);
}

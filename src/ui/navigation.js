/* Seleccionar un lugar, entrar en él (vuelo de cámara y ficha) y salir. La URL lleva el lugar abierto (#id). */
import { placeById } from '../world/places.js';
import { state } from '../state.js';
import { canvas, camera, motion, cameraOn } from '../view/camera.js';
import { $ } from '../util.js';
import { updateUI } from './update.js';

/* Prepara la era y las capas para que el lugar se vea: la nave cambia a su era, la nebulosa enciende su capa */
function reveal(id) {
  const p = placeById[id];
  if (p.isShip) state.era = p.era;
  else if (p.isNebula) state.layers.nebulae = true;
  return id;
}

function setHash(hash) {
  try {
    if (location.hash.slice(1) !== hash) location.hash = hash;
  } catch {}
}

/* Primer toque: selecciona y centra un poco */
export function selectPlace(id) {
  state.selected = id;
  motion.goal = cameraOn(id, Math.max(camera.scale, 260));
  updateUI();
}

/* Entrar: la cámara vuela hasta el planeta y se abre su ficha. De planeta a planeta, se aleja a mitad de camino */
export function enterPlace(id) {
  id = reveal(id);
  if (state.focused === id) return;
  motion.flight = { t: 0, from: { ...camera }, to: cameraOn(id, 2400), dip: state.focused ? 0.2 : 1 };
  state.focused = state.selected = id;
  state.hovered = null;
  motion.goal = null;
  motion.lockUntil = performance.now() + 700;
  updateUI();
  /* La ficha empieza arriba y repite su animación de entrada */
  const card = $('card');
  card.scrollTop = 0;
  card.style.animation = 'none';
  card.offsetWidth;
  card.style.animation = '';
  setHash(id);
}

/* Salir del planeta: vuelve al mapa algo alejado, con el planeta aún seleccionado */
export function leavePlace() {
  if (!state.focused) return;
  const id = state.focused;
  state.focused = motion.flight = null;
  motion.lockUntil = performance.now() + 900;
  motion.goal = cameraOn(id, 420);
  updateUI();
  setHash('mapa');
  canvas.focus({ preventScroll: true });
}

/* Escape o toque en el vacío: sale del planeta o, si no hay ninguno abierto, quita la selección */
export function dismiss() {
  if (state.focused) leavePlace();
  else {
    state.selected = null;
    updateUI();
  }
}

/* Abre directamente el lugar de la URL, sin vuelo (al cargar la página) */
export function openFromHash() {
  const id = location.hash.slice(1);
  if (!placeById[id]) return;
  state.focused = state.selected = reveal(id);
  Object.assign(camera, cameraOn(id, 2400));
  placeById[id].focus = 1;
}

/* Atrás y adelante del navegador */
export function initNavigation() {
  addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (placeById[id]) enterPlace(id);
    else leavePlace();
  });
  $('back').onclick = leavePlace;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') dismiss();
  });
}

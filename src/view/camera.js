/* Cámara del mapa: qué parte de la galaxia se ve, a qué zoom y cómo se mueve.

   Coordenadas del mapa: x = columna de la cuadrícula (A = 0), y = fila. En pantalla el mapa se ve
   algo inclinado: las distancias verticales se multiplican por TILT. */
import { places, placeById } from '../world/places.js';
import { isShown } from '../world/factions.js';
import { state } from '../state.js';
import { enterPlace, leavePlace } from '../ui/navigation.js';
import { reducedMotion } from '../util.js';

export const TILT = 0.7;

/* Lienzo principal */
export const canvas = document.getElementById('map');
export const ctx = canvas.getContext('2d');

/** Punto del mapa en el centro de la vista y píxeles por casilla */
export const camera = { x: 12.6, y: 11, scale: 62 };

/** Medidas de la pantalla y de la zona libre para el mapa (las calcula view/layout.js) */
export const viewport = {
  width: 0,
  height: 0,
  /** Píxeles físicos por píxel CSS (máximo 2) */
  pixelRatio: 1,
  /** Dónde cae en pantalla el centro de la cámara. Se desliza hacia targetX/Y al abrir o cerrar la ficha */
  centerX: 0,
  centerY: 0,
  targetX: 0,
  targetY: 0,
  /** Borde inferior de la cabecera: nada se rotula por encima */
  headerBottom: 120,
  /** Ancho que queda libre para el mapa (sin la ficha) */
  freeWidth: 0,
  /** Rectángulos de los controles flotantes (columna, leyenda…): los rótulos los esquivan */
  overlays: [],
  /** Radio en pantalla del planeta ampliado */
  focusRadius: 100,
};

/** Movimientos en curso */
export const motion = {
  /** Destino al que la cámara se desliza poco a poco: { x, y, scale }, o null */
  goal: null,
  /** Vuelo hacia un planeta: { t (0–1), from, to, dip (cuánto se aleja a mitad de camino) }, o null */
  flight: null,
  /** Hasta cuándo se ignoran el zoom y el arrastre (tras entrar o salir de un planeta) */
  lockUntil: 0,
};

/* Del mapa a la pantalla */
export const toScreenX = (x) => (x - camera.x) * camera.scale + viewport.centerX;
export const toScreenY = (y) => (y - camera.y) * camera.scale * TILT + viewport.centerY;

/* De la pantalla al mapa */
export const toMapX = (x) => (x - viewport.centerX) / camera.scale + camera.x;
export const toMapY = (y) => (y - viewport.centerY) / (camera.scale * TILT) + camera.y;

/* Posición en pantalla de un lugar. La nave se dibuja a un lado de su planeta, a distancia fija en píxeles */
export function screenPos(p) {
  if (p.anchorId)
    return {
      x: toScreenX(p.anchorX) + Math.max(17, camera.scale * 0.13),
      y: toScreenY(p.anchorY) - Math.max(15, camera.scale * 0.1),
    };
  return { x: toScreenX(p.x), y: toScreenY(p.y) };
}

/* Radio en pantalla de un lugar al zoom actual */
export function placeRadius(p) {
  const s = camera.scale;
  if (p.isNebula) return Math.min(60, Math.max(4, s * 0.12 * p.nebulaSize));
  if (p.isShip) return Math.min(38, s * 0.055);
  const tierSize = [1.2, 1, 0.8][p.tier];
  return Math.min(36, Math.max([2.6, 2.1, 1.5][p.tier], s * 0.034)) * tierSize * (p.id === state.selected ? 1.1 : 1);
}

/* Zoom mínimo: la galaxia entera cabe en la zona libre */
export const minScale = () =>
  Math.max(12, Math.min(viewport.freeWidth / 20, (viewport.height / 2 + 26 - viewport.headerBottom) / 7.4));

/* Mantiene la cámara dentro de la galaxia y entre el zoom mínimo y el máximo */
export function clampCamera() {
  const flying = state.focused || motion.flight || motion.goal;
  const max = flying || (camera.scale > 900 && performance.now() < motion.lockUntil) ? 3000 : 900;
  camera.scale = Math.min(max, Math.max(minScale(), camera.scale));
  camera.x = Math.min(21.5, Math.max(4.5, camera.x));
  camera.y = Math.min(21.5, Math.max(1.5, camera.y));
}

/* Cámara centrada en un lugar */
export const cameraOn = (id, scale) => ({ x: placeById[id].x, y: placeById[id].y, scale });

/* Zoom por un factor alrededor de un punto de la pantalla (por defecto, el centro).
   Al pasar del zoom máximo junto a un planeta, entra en él */
export function zoomAt(factor, x = viewport.centerX, y = viewport.centerY) {
  if (performance.now() < motion.lockUntil) return;
  if (state.focused) {
    if (factor < 1) leavePlace();
    return;
  }
  if (factor > 1 && camera.scale * factor > 880) {
    let nearest = null;
    let best = camera.scale * 0.2;
    for (const p of places) {
      if (!isShown(p)) continue;
      const pos = screenPos(p);
      const d = Math.hypot(pos.x - x, pos.y - y);
      if (d < best) {
        best = d;
        nearest = p.id;
      }
    }
    if (nearest) return enterPlace(nearest);
  }
  motion.goal = null;
  /* El punto del mapa bajo el cursor se queda bajo el cursor */
  const mapX = toMapX(x);
  const mapY = toMapY(y);
  camera.scale *= factor;
  clampCamera();
  camera.x = mapX - (x - viewport.centerX) / camera.scale;
  camera.y = mapY - (y - viewport.centerY) / (camera.scale * TILT);
  clampCamera();
}

/* Avanza los movimientos de cámara. dt: segundos desde el fotograma anterior */
export function stepCamera(dt) {
  const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
  viewport.centerX += (viewport.targetX - viewport.centerX) * ease;
  viewport.centerY += (viewport.targetY - viewport.centerY) * ease;

  const { goal } = motion;
  if (goal) {
    for (const k of ['x', 'y', 'scale']) camera[k] += (goal[k] - camera[k]) * ease;
    const left = Math.abs(goal.x - camera.x) + Math.abs(goal.y - camera.y) + Math.abs(goal.scale - camera.scale) / 50;
    if (left < 0.01) motion.goal = null;
  }

  const { flight } = motion;
  if (flight) {
    flight.t = reducedMotion ? 1 : Math.min(1, flight.t + dt / (flight.dip < 1 ? 1.7 : 1.15));
    const u = flight.t;
    const eased = u * u * u * (u * (u * 6 - 15) + 10);
    const { from, to, dip } = flight;
    camera.x = from.x + (to.x - from.x) * eased;
    camera.y = from.y + (to.y - from.y) * eased;
    /* El zoom avanza en escala logarítmica y, de planeta a planeta, se aleja a mitad de camino */
    camera.scale = from.scale * (to.scale / from.scale) ** eased * dip ** Math.sin(Math.PI * u);
    if (u === 1) motion.flight = null;
  }

  /* Cuánto está ampliado cada lugar: sube con el vuelo hacia él y baja al salir */
  for (const p of places) {
    p.focus ??= 0;
    if (p.id === state.focused) {
      const progress = flight ? (flight.dip < 1 ? Math.max(0, flight.t - 0.45) / 0.55 : flight.t) : 1;
      p.focus = Math.max(p.focus, progress);
    } else p.focus = reducedMotion ? 0 : Math.max(0, p.focus - dt * 2.6);
  }
}

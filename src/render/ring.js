/* Anillos con modelos 3D: el de astilleros de Kuat y los asteroides de Bothawui. Mientras se descargan, o si no hay WebGL,
   se ve el del shader de planetas (RINGS, en world/places.js). */
import { ctx } from '../view/camera.js';
import { RING_AXIS } from '../world/places.js';
import { hash3, reducedMotion, TAU } from '../util.js';
import { shipModel } from './ships.js';
import { drawModelImage } from './modelImage.js';
import { asteroidsReady, drawAsteroid } from './asteroids.js';

const RING_MODELS = { kuat: 'kuatRing' };

/* Borde exterior, en radios del planeta; inclinación hacia un lado y hacia el espectador; segundos por vuelta */
const OUTER = 1.55;
const [ROLL, PITCH] = RING_AXIS;
const TURN_SECONDS = 600;

/* Asteroides de Bothawui: cuántos y entre qué distancias, en radios del planeta */
const ASTEROIDS = 260;
const ASTEROID_BELT = [1.3, 1.52];
/* Radio del planeta, en píxeles, desde el que se distinguen: más lejos sigue el anillo del shader */
const ASTEROIDS_FROM = 14;

const modelOf = (p) => RING_MODELS[p.id] && shipModel(RING_MODELS[p.id]);

const hasAsteroids = (p, r) => p.id === 'bothawui' && r >= ASTEROIDS_FROM && asteroidsReady();

/** ¿El anillo de este planeta, con radio r, es de modelos y no del shader? */
export const hasRingModel = (p, r) => hasAsteroids(p, r) || !!modelOf(p)?.ready;

const turnOf = (t) => (reducedMotion ? 0 : (t / 1000 / TURN_SECONDS) * TAU);

function drawAsteroidRing(p, r, t) {
  const [inner, outer] = ASTEROID_BELT;
  const rocks = Array.from({ length: ASTEROIDS }, (_, i) => {
    const angle = hash3(i, 1, 9) * TAU - turnOf(t);
    return { i, angle, depth: Math.sin(angle) };
  }).sort((a, b) => a.depth - b.depth);
  for (const { i, angle, depth } of rocks) {
    const distance = (inner + hash3(i, 2, 9) * (outer - inner)) * r;
    const px = Math.cos(angle) * distance;
    const py = (depth * Math.sin(PITCH) + (hash3(i, 3, 9) - 0.5) * 0.03) * distance;
    /* Muchos pequeños y unos pocos grandes; los de delante, algo mayores */
    const size = r * (0.007 + hash3(i, 4, 9) ** 6 * 0.05) * (1 + depth * 0.15);
    drawAsteroid(
      p.id,
      i,
      px * Math.cos(ROLL) - py * Math.sin(ROLL),
      px * Math.sin(ROLL) + py * Math.cos(ROLL),
      size,
      t,
    );
  }
}

/** Pinta el anillo sobre un planeta ya dibujado, de radio r. La mitad de atrás no tapa el globo */
export function drawRingModel(p, x, y, r, t) {
  if (!hasRingModel(p, r)) return;
  const reach = r * OUTER * 1.1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ROLL);
  ctx.beginPath();
  ctx.rect(-reach, 0, reach * 2, reach);
  ctx.moveTo(-reach, 0);
  ctx.lineTo(-r, 0);
  ctx.arc(0, 0, r, Math.PI, TAU);
  ctx.lineTo(reach, 0);
  ctx.lineTo(reach, -reach);
  ctx.lineTo(-reach, -reach);
  ctx.closePath();
  ctx.clip();
  if (hasAsteroids(p, r)) {
    /* Sin girar el lienzo, para que la luz les llegue como al planeta */
    ctx.rotate(-ROLL);
    drawAsteroidRing(p, r, t);
  } else drawModelImage(p.id, modelOf(p), 0, 0, r * OUTER, { yaw: turnOf(t), pitch: PITCH, exposure: 1.15 });
  ctx.restore();
}

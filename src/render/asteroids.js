/* Asteroides con modelo 3D, y los escombros de un planeta destruido. */
import { ctx } from '../view/camera.js';
import { hash3, reducedMotion, TAU } from '../util.js';
import { shipModel } from './ships.js';
import { drawModelImage } from './modelImage.js';

const MODELS = ['asteroid1', 'asteroid2', 'asteroid3', 'asteroid4'];
/* Por debajo de este radio, en píxeles, no se distingue un modelo */
const MIN_RADIUS = 1.2;
const COLORS = ['#9a8d7e', '#5a5048', '#c2b4a0'];

/* Algo más claros y cálidos que sus texturas */
const LOOK = { exposure: 1.7, tint: '#d9c4a4', tintStrength: 0.4 };

/** ¿Están ya listos los modelos? */
export const asteroidsReady = () => MODELS.map(shipModel).every((model) => model?.ready);

/* Ángulo girado en el tiempo t por la roca i: cada una a su ritmo, entre min y max segundos por vuelta, y hacia su lado */
function turnOf(i, k, t, min, max) {
  if (reducedMotion) return 0;
  const seconds = min + hash3(i, k, 1) * (max - min);
  return (t / 1000 / seconds) * TAU * (hash3(i, k, 2) < 0.5 ? 1 : -1);
}

/** Pinta el asteroide i de un lugar, con centro (x, y) y radio size, girando sobre sí mismo.
    Muy pequeño, o mientras se descarga el modelo, es una mancha de seis lados */
export function drawAsteroid(id, i, x, y, size, t) {
  const spin = hash3(i, 7, 1) * TAU + turnOf(i, 8, t, 90, 300);
  const model = size >= MIN_RADIUS && shipModel(MODELS[i % MODELS.length]);
  if (model?.ready) {
    /* Cada uno enseña una cara distinta */
    const pitch = (hash3(i, 9, 1) - 0.5) * 2.4;
    return drawModelImage(`${id} ${i}`, model, x, y, size * 1.15, { yaw: spin, pitch, ...LOOK });
  }
  ctx.fillStyle = COLORS[i % 3];
  ctx.beginPath();
  for (let k = 0; k < 6; k++)
    ctx.lineTo(
      x + Math.cos(k * 1.05 + spin) * size * (0.7 + hash3(i, k, 4) * 0.5),
      y + Math.sin(k * 1.05 + spin) * size * (0.7 + hash3(i, k, 5) * 0.5),
    );
  ctx.fill();
}

const DEBRIS = 110;

/** Escombros de un planeta destruido, de radio r: rocas que se mueven muy despacio alrededor del centro, unas hacia un lado y otras
    hacia el otro */
export function drawDebris(p, x, y, r, t) {
  const rocks = Array.from({ length: DEBRIS }, (_, i) => {
    const angle = hash3(i, 1, 1) * TAU + turnOf(i, 6, t, 400, 1000);
    const distance = Math.sqrt(hash3(i, 2, 1)) * r * 1.12;
    return { i, dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance * 0.55 };
  }).sort((a, b) => a.dy - b.dy);
  for (const { i, dx, dy } of rocks) drawAsteroid(p.id, i, x + dx, y + dy, r * (0.02 + hash3(i, 3, 1) ** 4 * 0.15), t);
}

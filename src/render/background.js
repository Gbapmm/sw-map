/* Fondo del mapa: cielo, estrellas que titilan, imagen de la galaxia con su halo y campo de estrellas WebGL. */
import { ctx, camera, viewport, TILT, toScreenX, toScreenY } from '../view/camera.js';
import { glCanvas, webglReady, drawStarField } from './webgl.js';
import { asset, hash3, makeCanvas, reducedMotion, TAU } from '../util.js';

/* Centro y radio de la imagen de la galaxia, en casillas del mapa */
const GALAXY_X = 10.95;
const GALAXY_Y = 11.38;
const GALAXY_RADIUS = 11.8;
/* Hasta dónde llega el halo decorativo */
const HALO_RADIUS = GALAXY_RADIUS * 1.75;

let sky = null;
let halo = null;
/* La galaxia a varias resoluciones, de menor a mayor: [ancho, imagen] */
const galaxyLevels = [];
/* Aparece poco a poco al cargar (0–1) */
let galaxyFadeIn = 0;

/* Estrellas del fondo 2D: [x, y (0–1 de la pantalla), paralaje, tamaño, opacidad, fase del titileo] */
const twinkles = Array.from({ length: 560 }, (_, i) => [
  hash3(i, 1, 9),
  hash3(i, 2, 9),
  0.01 + hash3(i, 3, 9) * 0.05,
  0.45 + hash3(i, 4, 9) ** 6 * 1.5,
  0.2 + hash3(i, 5, 9) * 0.6,
  hash3(i, 6, 9),
]);

/* Mancha de luz radial de un color, cacheada. La usan el control político, las regiones y los puntos de los planetas */
const glows = {};
export function glowSprite(color) {
  if (glows[color]) return glows[color];
  const canvas = makeCanvas(128);
  const c = canvas.getContext('2d');
  const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, color + 'aa');
  gradient.addColorStop(0.45, color + '50');
  gradient.addColorStop(1, color + '00');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 128, 128);
  return (glows[color] = canvas);
}

/* Halo decorativo: la propia imagen, ampliada en varias capas y muy desenfocada, para que la galaxia se disuelva
   poco a poco en vez de acabar en seco. Se desenfoca reduciéndola a un lienzo pequeño y volviéndola a ampliar
   (funciona en todos los navegadores). Solo se ve en un anillo: el centro queda como estaba. */
function makeHalo(image) {
  const n = 160;
  const small = makeCanvas(n);
  const c = small.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.globalCompositeOperation = 'lighter';
  c.translate(n / 2, n / 2);
  /* Copias cada vez mayores y algo giradas: prolongan los brazos en vez de dibujar anillos.
     Se suman (lighter) para no perder brillo al desenfocar. [tamaño, opacidad, giro] */
  for (const [size, alpha, turn] of [
    [1.1, 0.8, 0.18],
    [1.28, 0.65, 0.4],
    [1.48, 0.5, 0.66],
    [1.7, 0.38, 0.95],
  ]) {
    const w = (n * size) / 1.75;
    c.globalAlpha = alpha;
    c.rotate(turn);
    c.drawImage(image, -w / 2, -w / 2, w, w);
    c.rotate(-turn);
  }
  const big = makeCanvas(512);
  const b = big.getContext('2d');
  b.imageSmoothingQuality = 'high';
  b.drawImage(small, 0, 0, 512, 512);
  b.globalCompositeOperation = 'destination-in';
  const ring = b.createRadialGradient(256, 256, 0, 256, 256, 256);
  ring.addColorStop(0, '#0000');
  ring.addColorStop(0.48, '#0000');
  ring.addColorStop(0.6, '#000f');
  ring.addColorStop(0.78, '#000a');
  ring.addColorStop(1, '#0000');
  b.fillStyle = ring;
  b.fillRect(0, 0, 512, 512);
  return big;
}

function scaled(image, size) {
  const canvas = makeCanvas(size);
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(image, 0, 0, size, size);
  return canvas;
}

/* Carga las imágenes. En pantallas grandes, la galaxia a 4096 px; si no (o si falla), la de 2048 */
export function loadBackground() {
  const large =
    Math.max(screen.width, screen.height) * Math.min(2, devicePixelRatio || 1) > 1900 &&
    Math.min(screen.width, screen.height) > 600;
  const galaxy = new Image();
  galaxy.onload = () => {
    const n = galaxy.naturalWidth;
    galaxyLevels.push([n, galaxy]);
    halo = makeHalo(galaxy);
    /* Versiones reducidas a la mitad, hasta 1024 px: de lejos, una imagen del tamaño justo se ve más nítida */
    let previous = galaxy;
    for (let size = n / 2; size >= 1024; size /= 2) galaxyLevels.unshift([size, (previous = scaled(previous, size))]);
  };
  galaxy.onerror = () => {
    if (!galaxy.src.includes('-m')) galaxy.src = asset('galaxy-m.webp');
  };
  galaxy.src = asset(large ? 'galaxy.webp' : 'galaxy-m.webp');

  const skyImage = new Image();
  skyImage.onload = () => (sky = skyImage);
  skyImage.src = asset('sky.webp');
}

/* Dibuja un nivel de la galaxia, recortado a lo que se ve */
function drawGalaxyLevel([size, image], alpha) {
  if (alpha <= 0.01) return;
  const { width: W, height: H } = viewport;
  const radius = GALAXY_RADIUS * camera.scale;
  const pxPerScreen = size / (2 * radius);
  const left = toScreenX(GALAXY_X) - radius;
  const top = toScreenY(GALAXY_Y) - radius * TILT;
  const x0 = Math.max(0, -left * pxPerScreen);
  const x1 = Math.min(size, (W - left) * pxPerScreen);
  const y0 = Math.max(0, (-top * pxPerScreen) / TILT);
  const y1 = Math.min(size, ((H - top) * pxPerScreen) / TILT);
  /* Más tenue al acercarse, para que se lean los planetas */
  ctx.globalAlpha =
    alpha * (reducedMotion ? 1 : galaxyFadeIn) * Math.max(0.3, 0.92 - Math.max(0, Math.log2(camera.scale / 110)) * 0.2);
  if (x1 > x0 && y1 > y0)
    ctx.drawImage(
      image,
      x0,
      y0,
      x1 - x0,
      y1 - y0,
      left + x0 / pxPerScreen,
      top + (y0 / pxPerScreen) * TILT,
      (x1 - x0) / pxPerScreen,
      ((y1 - y0) / pxPerScreen) * TILT,
    );
}

/* Dibuja todo el fondo. Deja el contexto con opacidad 1 y mezcla normal */
export function drawBackground(t) {
  const { width: W, height: H, pixelRatio } = viewport;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#0c1628';
  ctx.fillRect(0, 0, W, H);

  /* Cielo: se desplaza un poco con la cámara (paralaje) */
  if (sky) {
    const k = Math.max(W / 2400, H / 1500) * 1.2;
    const w = 2400 * k;
    const h = 1500 * k;
    ctx.drawImage(
      sky,
      (W - w) / 2 - ((camera.x - 11) / 11) * (w - W) * 0.45,
      (H - h) / 2 - ((camera.y - 10.6) / 11) * (h - H) * 0.45,
      w,
      h,
    );
  }

  ctx.fillStyle = '#e6eeff';
  for (const [x, y, parallax, size, alpha, phase] of twinkles) {
    ctx.globalAlpha = alpha * (reducedMotion ? 1 : 0.8 + 0.2 * Math.sin((t / 900) * (0.5 + phase) + phase * 40));
    ctx.beginPath();
    ctx.arc(
      (((x * W - camera.x * camera.scale * parallax) % W) + W) % W,
      (((y * H - camera.y * camera.scale * parallax) % H) + H) % H,
      size,
      0,
      TAU,
    );
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'lighter';
  if (halo) {
    const r = HALO_RADIUS * camera.scale;
    ctx.globalAlpha = (reducedMotion ? 1 : galaxyFadeIn) * 0.55;
    ctx.drawImage(halo, toScreenX(GALAXY_X) - r, toScreenY(GALAXY_Y) - r * TILT, r * 2, r * 2 * TILT);
  }
  if (galaxyLevels.length) {
    galaxyFadeIn = Math.min(1, galaxyFadeIn + 0.03);
    /* Se usa el nivel justo para el zoom. Muy de cerca se funde con el más pequeño, que se ve suave en vez de pixelado */
    const closeUp = Math.min(1, Math.max(0, (camera.scale - 200) / 200));
    const needed = GALAXY_RADIUS * camera.scale * 2 * pixelRatio;
    drawGalaxyLevel(galaxyLevels.find((level) => level[0] >= needed) || galaxyLevels.at(-1), 1 - closeUp);
    drawGalaxyLevel(galaxyLevels[0], closeUp);
  }
  ctx.globalAlpha = 1;

  if (webglReady) {
    drawStarField(Math.min(0.66, 0.3 + camera.scale / 700));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(glCanvas, 0, 0);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }
  ctx.globalCompositeOperation = 'source-over';
}

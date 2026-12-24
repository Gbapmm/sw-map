/* Naves. Las que tienen modelo 3D (SHIP_MODELS) lo descargan la primera vez que se dibujan; mientras tanto,
   o si falla, se ve un casco genérico hecho de cajas y secciones, sombreado cara a cara en el lienzo 2D. */
import { ERAS } from '../data/index.js';
import { ctx } from '../view/camera.js';
import { asset, reducedMotion, TAU } from '../util.js';

/* Modelos 3D: archivo en public/ y, en las naves, casco genérico que se ve mientras se descarga */
const SHIP_MODELS = {
  executor: { file: 'models/executor-lite.glb', fallback: 'long' },
  /* El anillo de astilleros de Kuat (render/ring.js) */
  kuatRing: { file: 'models/kuat-ring-lite.glb' },
  /* Asteroides (render/asteroids.js) */
  asteroid1: { file: 'models/asteroid-1-lite.glb' },
  asteroid2: { file: 'models/asteroid-2-lite.glb' },
  asteroid3: { file: 'models/asteroid-3-lite.glb' },
  asteroid4: { file: 'models/asteroid-4-lite.glb' },
};

/* Modelos ya pedidos, por casco: { model } cuando están listos */
const loadedModels = {};

/** El modelo de un casco, o undefined mientras no esté listo */
export function shipModel(hull) {
  if (!loadedModels[hull]) {
    const entry = (loadedModels[hull] = {});
    import('./shipModel.js')
      .then(({ loadShipModel }) => loadShipModel(asset(SHIP_MODELS[hull].file)))
      .then((model) => (entry.model = model))
      .catch((error) => console.warn('Modelo 3D no disponible:', error));
  }
  return loadedModels[hull].model;
}

/* Cascos genéricos por nombre. Cada uno es una lista de caras { v: vértices [x, y, z], g: brilla (motores) } */
const HULLS = {};

/* Caja alineada con los ejes */
function addBox(faces, x0, x1, y0, y1, z0, z1) {
  const v = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y1, z0],
    [x0, y1, z0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ];
  for (const face of [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [3, 2, 6, 7],
    [0, 3, 7, 4],
    [1, 2, 6, 5],
  ])
    faces.push({ v: face.map((i) => v[i]) });
}

/* Cuerpo alargado a lo largo de z, unido por secciones elípticas [z, ancho, alto, desplazamiento vertical].
   La tapa trasera brilla (motores) si glow */
function addLoft(faces, sections, x = 0, y = 0, sides = 8, glow = true) {
  const rings = sections.map(([z, w, h, dy = 0]) =>
    Array.from({ length: sides }, (_, i) => {
      const a = ((i + 0.5) / sides) * TAU;
      return [x + Math.cos(a) * w, y + dy + Math.sin(a) * h, z];
    }),
  );
  for (let k = 1; k < rings.length; k++)
    for (let i = 0; i < sides; i++)
      faces.push({ v: [rings[k - 1][i], rings[k - 1][(i + 1) % sides], rings[k][(i + 1) % sides], rings[k][i]] });
  faces.push({ v: rings[0] }, { v: rings.at(-1), g: glow });
}

/* "long": acorazado alargado con puente y dos góndolas de motores */
{
  const faces = [];
  addLoft(faces, [
    [-1, 0.13, 0.05],
    [-0.86, 0.17, 0.07],
    [-0.76, 0.06, 0.05],
    [-0.1, 0.075, 0.07],
    [0.3, 0.09, 0.1],
    [0.42, 0.17, 0.11],
    [0.86, 0.18, 0.12],
    [0.98, 0.12, 0.08],
  ]);
  for (const [z, h] of [
    [-0.4, 0.13],
    [-0.05, 0.17],
    [0.2, 0.2],
  ])
    addBox(faces, -0.025, 0.025, 0.05, h, z, z + 0.14);
  addBox(faces, -0.06, 0.06, 0.1, 0.24, 0.5, 0.7);
  for (const side of [-1, 1]) {
    addLoft(
      faces,
      [
        [0.2, 0.03, 0.03],
        [0.35, 0.055, 0.055],
        [0.9, 0.055, 0.055],
        [1.02, 0.035, 0.035],
      ],
      side * 0.29,
      0,
      6,
    );
    addBox(faces, Math.min(side * 0.1, side * 0.29), Math.max(side * 0.1, side * 0.29), -0.018, 0.018, 0.5, 0.72);
  }
  HULLS.long = faces;
}

/* Dibuja la nave de un lugar con centro (x, y) y tamaño size. Con modelo 3D va siempre en vuelo, despacio
   (es una nave enorme): en el mapa, con su color propio, un balanceo leve y sin polvo estelar; en la ficha,
   extremadamente lenta, con polvo estelar y un toque del color de su bando */
export function drawShip(p, x, y, size, t) {
  const factionHex = ERAS[p.era].factions[p.faction].color;
  let hull = p.hull;
  if (SHIP_MODELS[hull]) {
    const model = shipModel(hull);
    if (model?.ready) {
      const options = {
        yaw: 1.05 - (p.spinOffset || 0),
        pitch: 0.42,
        tint: factionHex,
        still: reducedMotion,
      };
      const drawn =
        size < 90
          ? model.fly(ctx, x, y, size * 1.12, t, { ...options, tintStrength: 0, pace: 0.3, dust: 0 })
          : model.fly(ctx, x, y, size * 1.05, t, { ...options, tintStrength: 0.12, pace: 0.03, dustReach: 1.12 });
      if (drawn) return;
    }
    hull = SHIP_MODELS[hull].fallback;
  }

  const yaw = p.index + (p.spinOffset || 0) * -1 + (reducedMotion ? 0.6 : t / 9000);
  const pitch = 0.42;
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const faction = [1, 3, 5].map((i) => parseInt(factionHex.slice(i, i + 2), 16));

  /* Gira cada cara, calcula su luz y la ordena de atrás adelante */
  const shaded = [];
  for (const face of HULLS[hull]) {
    const v = face.v.map(([x0, y0, z0]) => {
      const x1 = x0 * cosYaw - z0 * sinYaw;
      const z1 = x0 * sinYaw + z0 * cosYaw;
      return [x1, y0 * cosPitch - z1 * sinPitch, y0 * sinPitch + z1 * cosPitch];
    });
    const [a, b, c] = v;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const length = Math.hypot(...normal) || 1;
    const flip = normal[2] < 0 ? -1 / length : 1 / length;
    normal = normal.map((k) => k * flip);
    shaded.push([
      v.reduce((s, k) => s + k[2], 0) / v.length,
      v,
      Math.max(0, -0.5 * normal[0] + 0.62 * normal[1] + 0.6 * normal[2]),
      face.g,
    ]);
  }
  shaded.sort((a, b) => a[0] - b[0]);

  ctx.lineJoin = 'round';
  for (const [, v, light, glow] of shaded) {
    const k = 0.27 + light * 0.9;
    /* Pequeña: del color de su bando. Grande: gris metálico con un toque del bando; los motores, brillantes */
    const color =
      size < 30
        ? faction.map((q) => q * (0.55 + light * 0.75) + 25 * light)
        : glow
          ? faction.map((q) => q * 0.6 + 100)
          : [158, 164, 176].map((q, i) => (q * 0.8 + faction[i] * 0.2) * k);
    ctx.beginPath();
    for (const q of v) ctx.lineTo(x + q[0] * size, y - q[1] * size);
    ctx.closePath();
    ctx.fillStyle = `rgb(${color.map((q) => Math.min(255, q | 0))})`;
    ctx.fill();
    ctx.strokeStyle = size > 90 ? `rgba(${faction},.22)` : size < 30 ? 'rgba(8,14,26,.25)' : 'rgba(8,14,26,.55)';
    ctx.lineWidth = size > 90 ? 0.8 : 0.4;
    ctx.stroke();
    /* De cerca, ventanillas encendidas en las caras del casco */
    if (size > 90 && !glow && v.length === 4) {
      ctx.fillStyle = '#ffe2a0';
      for (let i = 0; i < 3; i++) {
        const e = 0.2 + i * 0.3;
        const h = 0.3 + (i % 2) * 0.4;
        const q = [0, 1].map(
          (j) => (v[0][j] * (1 - e) + v[1][j] * e) * (1 - h) + (v[3][j] * (1 - e) + v[2][j] * e) * h,
        );
        ctx.globalAlpha *= 0.75;
        ctx.fillRect(x + q[0] * size, y - q[1] * size, 1.3, 1.3);
        ctx.globalAlpha /= 0.75;
      }
    }
  }
}

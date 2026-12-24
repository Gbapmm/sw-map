/* Lugares del mapa: planetas, naves-nación y nebulosas, todos en una sola lista.
   Se montan una vez al cargar, a partir de las filas de data/. */
import { PLANETS, BEST_KNOWN, SHIPS, NEBULAE, LOOKS, CUSTOM_LOOKS, TERRAIN } from '../data/index.js';
import { hash3, hexToRgb, columnLetter, TAU } from '../util.js';

/**
 * @typedef {object} Place
 * @property {string} id            También es el #ancla de la URL.
 * @property {string} name
 * @property {number} x             Columna de la cuadrícula (A = 0), con decimales.
 * @property {number} y             Fila de la cuadrícula.
 * @property {string} region        Letra de REGIONS.
 * @property {0|1|2} tier           0 = gran mundo, 1 = intermedio, 2 = menor. Tamaño del punto y zoom al que sale el nombre.
 * @property {number} rank          Importancia: ordena el buscador y la prioridad de los rótulos.
 * @property {boolean} canon        Mundo con ficha propia (no es un sistema menor).
 * @property {string} description   Vacío en los sistemas menores sin texto propio: se genera (ui/describe.js).
 * @property {string} [wiki]        Título en Wookieepedia, si no coincide con el nombre.
 * @property {number} index         Número fijo, por orden de la lista. Semilla de su aspecto.
 * @property {string} gridCell      Casilla de la cuadrícula, p. ej. "R-16".
 * @property {boolean} isShip
 * @property {boolean} isNebula
 *
 * Aspecto (todos, aunque solo los planetas se dibujan como globo):
 * @property {string} look          Clave de LOOKS.
 * @property {boolean} [customLook] Sistema menor con aspecto a medida en CUSTOM_LOOKS.
 * @property {string} [terrain]     Letras de TERRAIN (solo sistemas menores; puede ir vacío).
 * @property {number} shader        Tipo de superficie para render/planet.frag.
 * @property {number[][]} colors    Cuatro colores [r, g, b] de la superficie.
 * @property {number[]} atmosphere  Color [r, g, b] del halo.
 * @property {number} spin          Velocidad de giro, en radianes por segundo; negativa, al revés.
 * @property {number} phase         Giro inicial.
 * @property {number[]} axis        Eje de giro: inclinación hacia la derecha y hacia el espectador, en radianes.
 * @property {string} color         Color "#rrggbb" para el punto de luz y el globo plano.
 *
 * Naves: hull, era, faction, shipClass, anchorId, anchorX, anchorY.
 * Nebulosas: nebulaSize, nebulaColors (tres "#rrggbb").
 *
 * Se van rellenando mientras se usa el mapa:
 * spinOffset (giro que le da el usuario), focus (0–1, cuánto está ampliado), screen ({x, y} en pantalla),
 * visible, labelSlot, factionColor, tint, nebulaRadius, nebulaDrawnAt.
 */

/** @type {Place[]} */
export const places = [];

/* Planetas y sistemas */
for (const [id, name, x, y, region, terrainOrLook, size, officialRank, text, ownText] of PLANETS) {
  const canon = size > 0;
  places.push({
    id,
    name,
    x,
    y,
    region,
    look: terrainOrLook,
    tier: Math.min(2, officialRank + 1),
    canon,
    description: (canon ? text : ownText) || '',
    wiki: canon ? undefined : text || undefined,
  });
}

/* Naves-nación: se dibujan junto a un planeta (o en una posición fija) y solo en su era */
for (const [id, name, era, faction, hull, shipClass, anchorId, wiki, description] of SHIPS) {
  const anchor = places.find((p) => p.id === anchorId) || { x: 7.8, y: 13.36, region: 'W' };
  places.push({
    id,
    name,
    x: anchor.x + (anchorId ? 0.13 : 0),
    y: anchor.y - (anchorId ? 0.1 / 0.7 : 0),
    anchorId,
    anchorX: anchor.x,
    anchorY: anchor.y,
    region: anchor.region,
    look: 'rock',
    tier: 2,
    canon: true,
    description,
    wiki,
    isShip: true,
    hull,
    era,
    faction,
    shipClass,
  });
}

for (const p of places) p.gridCell = columnLetter(p.x) + '-' + Math.floor(p.y);

/* Nebulosas */
for (const [id, name, x, y, region, size, colors, wiki, description] of NEBULAE) {
  places.push({
    id,
    name,
    x,
    y,
    region,
    isNebula: true,
    nebulaSize: size,
    nebulaColors: colors.split(' '),
    wiki,
    description,
    look: 'rock',
    tier: 1,
    canon: true,
    gridCell: columnLetter(x) + '-' + Math.floor(y),
  });
}

/* Importancia: la nave primero, luego las nebulosas, los más conocidos por su orden y el resto por rango */
for (const p of places) {
  const known = BEST_KNOWN.indexOf(p.id);
  if (p.isShip) p.rank = 200;
  else if (p.isNebula) p.rank = 10;
  else if (known >= 0) p.rank = 99 - known;
  else p.rank = (p.canon ? 3 : 0) - p.tier;
  if (known >= 0) p.tier = 0;
}

/* Números de los sistemas retirados de planets.js. No se reutilizan: el número es la semilla del aspecto y,
   si se corriera, cambiarían todos los planetas que van detrás. */
const RETIRED = [454, 455];
let nextIndex = 0;
for (const p of places) {
  while (RETIRED.includes(nextIndex)) nextIndex++;
  p.index = nextIndex++;
}

/** Lugares por id */
export const placeById = Object.fromEntries(places.map((p) => [p.id, p]));

/** Copia a los lugares los textos de los datos (nombre, descripción, clase de nave) tras cambiar de idioma */
export function syncPlaceTexts() {
  for (const [id, name, , , , , size, , text, ownText] of PLANETS) {
    placeById[id].name = name;
    placeById[id].description = (size > 0 ? text : ownText) || '';
  }
  for (const [id, , , , , shipClass, , , description] of SHIPS)
    Object.assign(placeById[id], { shipClass, description });
  for (const [id, name, , , , , , , description] of NEBULAE) Object.assign(placeById[id], { name, description });
}

/* Planetas con anillos, y estilo del anillo en el shader */
export const RINGS = { kuat: 1, bothawui: 2, lahmu: 3 };
/** Eje de los anillos, como Place.axis */
export const RING_AXIS = [0.306, 0.263];

/* Lo que tarda un planeta en dar una vuelta, entre el más rápido y el más lento */
const SPIN_SECONDS = [150, 400];

/* ---------- Separación ----------
   Algunos mundos comparten punto en el mapa oficial. Se apartan lo justo para que sus globos
   no se pisen a ningún zoom (las nebulosas no cuentan). */
{
  const bodies = places.filter((p) => !p.isNebula);
  const radius = (p) => 0.034 * 1.1 * [1.2, 1, 0.8][p.tier] * (RINGS[p.id] ? 1.62 : 1);
  for (let pass = 0; pass < 400; pass++) {
    let moved = false;
    for (let i = 0; i < bodies.length; i++)
      for (let j = 0; j < i; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const minDist = radius(a) + radius(b) + 0.012;
        let dx = a.x - b.x;
        let dy = (a.y - b.y) * 0.7;
        if (Math.abs(dx) >= minDist || Math.abs(dy) >= minDist) continue;
        let dist = Math.hypot(dx, dy);
        if (dist >= minDist - 1e-4) continue;
        if (dist < 0.004) {
          /* En el mismo punto: se separan en una dirección fija */
          const angle = (i * 2.4) % 6.283;
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          dist = 1;
        }
        const push = ((minDist - (dist === 1 ? 0 : dist)) * 0.52) / dist;
        a.x += dx * push;
        a.y += (dy * push) / 0.7;
        b.x -= dx * push;
        b.y -= (dy * push) / 0.7;
        moved = true;
      }
    if (!moved) break;
  }
}

/* ---------- Aspecto ---------- */

/* Sistemas menores: el tipo de superficie sale de su terreno según Wookieepedia; si no consta, de un sorteo fijo */
const RANDOM_LOOKS = ['desert', 'forest', 'plains', 'rock', 'ocean', 'ice', 'redrock', 'swamp', 'gas', 'lava'];
const RANDOM_ODDS = [0.2, 0.36, 0.5, 0.62, 0.74, 0.82, 0.9, 0.95, 0.985, 1];

for (const p of places) {
  if (p.canon) continue;
  const code = p.look;
  p.terrain = code;
  if (code) {
    if (/o/.test(code) && /[ab]/.test(code)) p.look = 'tropic';
    else if (/^[rm].*f/.test(code)) p.look = 'forest';
    else p.look = TERRAIN[code[0]].look;
  } else {
    const roll = hash3(p.index, 5, 2);
    p.look = RANDOM_LOOKS[RANDOM_ODDS.findIndex((v) => roll < v)];
  }
  /* Con aspecto a medida, ni sorteo ni variación de color */
  p.customLook = p.id in CUSTOM_LOOKS;
  if (p.customLook) p.look = CUSTOM_LOOKS[p.id].split('|')[0];
  p.randomTint = !p.customLook;
}

for (const p of places) {
  const custom = CUSTOM_LOOKS[p.id]?.split('|');
  const look = custom ? LOOKS[custom[0]] : LOOKS[p.look];
  p.shader = look.shader;
  p.colors = (custom ? custom.slice(1, 5) : look.colors).map(hexToRgb);
  if (p.randomTint) {
    /* Los sistemas menores varían un poco el color, para que no haya dos iguales */
    const channel = [0, 1, 2].map((i) => 0.82 + 0.36 * hash3(p.index, i, 8));
    const light = 0.85 + 0.3 * hash3(p.index, 4, 8);
    p.colors = p.colors.map((c) => c.map((v, i) => Math.min(1, v * channel[i] * light)));
  }
  p.atmosphere = hexToRgb(custom?.[5] || look.atmosphere);
  /* Cada mundo gira a su ritmo, hacia su lado y con su propio eje. Los que tienen anillos, a la par que ellos */
  const random = (k) => hash3(p.index, k, 21);
  const ringed = !!RINGS[p.id];
  p.spin =
    (TAU / (SPIN_SECONDS[0] + random(1) * (SPIN_SECONDS[1] - SPIN_SECONDS[0]))) * (ringed || random(2) < 0.5 ? 1 : -1);
  p.axis = ringed ? RING_AXIS : [(random(3) - 0.5) * 2.4, (random(4) - 0.5) * 1.2];
  /* El planeta perforado empieza enseñando el pozo */
  p.phase = look === LOOKS.cored ? -TAU / 4 - Math.sign(p.spin) * 0.5 : p.index * 1.7;
  p.color =
    '#' +
    p.colors[2]
      .map((v) =>
        Math.round(110 + v * 145)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
}

/* Ordenados de arriba abajo (para dibujar) y por importancia (para rotular) */
export const placesTopToBottom = [...places].sort((a, b) => a.y - b.y);
export const placesByRank = [...places].sort((a, b) => b.rank - a.rank);

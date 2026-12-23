/* Descripción generada de los sistemas menores, que no tienen texto propio. Dice su terreno, su región
   y por qué rutas pasa o, si no pasa ninguna, el mundo conocido más cercano. */
import { REGIONS, TERRAIN } from '../data/index.js';
import { places, placeById } from '../world/places.js';
import { mainRoutes } from '../world/routes.js';
import { lang, locale } from '../i18n/index.js';

/* «a, b y c» (en español, «e» delante de i- o hi-) */
function joinList(items) {
  if (items.length < 2) return items.join('');
  const last = items.at(-1);
  const and = lang === 'en' ? ' and ' : /^(i|hi)/.test(last) ? ' e ' : ' y ';
  return items.slice(0, -1).join(', ') + and + last;
}

/* Hasta tres terrenos con nombre, en palabras */
const terrainWords = (p) =>
  [...p.terrain]
    .filter((c) => TERRAIN[c]?.name)
    .slice(0, 3)
    .map((c) => TERRAIN[c].name);

/* El gran mundo más cercano y la distancia, ya formateada en años luz (una casilla son 5000) */
function nearestKnown(p) {
  let nearest;
  let best = 9;
  for (const q of places)
    if (q.tier === 0 && !q.isShip && !q.isNebula && q !== p) {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < best) {
        best = d;
        nearest = q;
      }
    }
  return nearest && [nearest, (Math.max(1, Math.round(best * 10)) * 500).toLocaleString(locale)];
}

/* Rutas principales que pasan por el lugar y, si es una sola, sus vecinos en ella */
function routesThrough(p) {
  const on = mainRoutes.filter((r) => r.stops.includes(p.id));
  if (on.length !== 1) return { on };
  const i = on[0].stops.indexOf(p.id);
  return { on, before: placeById[on[0].stops[i - 1]], after: placeById[on[0].stops[i + 1]] };
}

function describeEs(p) {
  const words = terrainWords(p);
  const what = p.terrain === 'G' ? 'Mundo gaseoso' : words.length ? 'Mundo de ' + joinList(words) : 'Sistema';
  let text = what + ' ' + REGIONS[p.region].inRegion + '.';
  const { on, before, after } = routesThrough(p);
  /* «la Ruta…», pero «el Corredor…» */
  const withArticle = (name) => (name.startsWith('Corredor') ? 'el ' : 'la ') + name;
  if (on.length > 1) text += ` En él se cruzan ${joinList(on.map((r) => withArticle(r.name)))}.`;
  else if (on[0]) {
    const route = (on[0].name.startsWith('Corredor') ? 'del ' : 'de la ') + on[0].name;
    text +=
      before && after ? ` Escala ${route}, entre ${before.name} y ${after.name}.` : ` Es uno de los extremos ${route}.`;
  } else {
    const near = nearestKnown(p);
    if (near) text += ` El mundo conocido más cercano es ${near[0].name}, a unos ${near[1]} años luz.`;
  }
  return text + (p.terrain ? '' : ' La wiki no describe su terreno: el aspecto que ves es inventado.');
}

function describeEn(p) {
  const words = terrainWords(p);
  const what = p.terrain === 'G' ? 'A gas world' : words.length ? 'A world of ' + joinList(words) : 'A system';
  let text = what + ' ' + REGIONS[p.region].inRegion + '.';
  const { on, before, after } = routesThrough(p);
  if (on.length > 1) {
    const routes = joinList(on.map((r) => 'the ' + r.name));
    text += ' ' + routes[0].toUpperCase() + routes.slice(1) + ' cross here.';
  } else if (on[0]) {
    text +=
      before && after
        ? ` A stop on the ${on[0].name}, between ${before.name} and ${after.name}.`
        : ` It lies at one end of the ${on[0].name}.`;
  } else {
    const near = nearestKnown(p);
    if (near) text += ` The nearest well-known world is ${near[0].name}, some ${near[1]} light-years away.`;
  }
  return text + (p.terrain ? '' : ' The wiki does not describe its terrain: the look shown here is invented.');
}

/* Texto de la ficha: el propio o, si no tiene, el generado */
export const describe = (p) => p.description || (lang === 'en' ? describeEn : describeEs)(p);

/* Datos del mapa, ya en el idioma de la página. El resto del código los importa siempre desde aquí.
   Los textos están en español; en inglés se descarga además i18n/en.js, que los sustituye. Al cambiar de idioma
   se traducen o se recuperan los originales, que se guardan aquí al cargar. */
import { lang } from '../i18n/index.js';
import { REGIONS } from './regions.js';
import { PLANETS, BEST_KNOWN } from './planets.js';
import { NEBULAE } from './nebulae.js';
import { SHIPS } from './ships.js';
import { MAIN_ROUTES, MINOR_ROUTES } from './routes.js';
import { ERAS, DEFAULT_ERA } from './eras.js';
import { LOOKS, CUSTOM_LOOKS, TERRAIN } from './looks.js';

/* Textos originales en español: lo mismo que cambia i18n/en.js */
const spanish = {
  regions: Object.values(REGIONS).map(({ name, inRegion }) => ({ name, inRegion })),
  looks: Object.values(LOOKS).map(({ name }) => name),
  terrain: Object.values(TERRAIN).map(({ name }) => name),
  routes: MAIN_ROUTES.map(({ name }) => name),
  eras: Object.values(ERAS).map(({ short, tiny, name, factions }) => ({
    short,
    tiny,
    name,
    factions: Object.values(factions).map(({ name, tiny }) => ({ name, tiny })),
  })),
  planets: PLANETS.map((row) => [row[1], row[8], row[9]]),
  nebulae: NEBULAE.map((row) => [row[1], row[8]]),
  ships: SHIPS.map((row) => [row[5], row[8]]),
};

function restoreSpanish() {
  Object.values(REGIONS).forEach((r, i) => Object.assign(r, spanish.regions[i]));
  Object.values(LOOKS).forEach((l, i) => (l.name = spanish.looks[i]));
  Object.values(TERRAIN).forEach((t, i) => (t.name = spanish.terrain[i]));
  MAIN_ROUTES.forEach((route, i) => (route.name = spanish.routes[i]));
  Object.values(ERAS).forEach((era, i) => {
    era.short = spanish.eras[i].short;
    era.tiny = spanish.eras[i].tiny;
    era.name = spanish.eras[i].name;
    Object.values(era.factions).forEach((f, j) => Object.assign(f, spanish.eras[i].factions[j]));
  });
  PLANETS.forEach((row, i) => ([row[1], row[8], row[9]] = spanish.planets[i]));
  NEBULAE.forEach((row, i) => ([row[1], row[8]] = spanish.nebulae[i]));
  SHIPS.forEach((row, i) => ([row[5], row[8]] = spanish.ships[i]));
}

/** Pone los textos de los datos en el idioma dado ('es' o 'en') */
export async function setDataLanguage(l) {
  if (l === 'en') {
    const { translate } = await import('../i18n/en.js');
    translate({ REGIONS, LOOKS, TERRAIN, MAIN_ROUTES, ERAS, PLANETS, NEBULAE, SHIPS });
  } else restoreSpanish();
}

if (lang === 'en') await setDataLanguage('en');

export {
  REGIONS,
  PLANETS,
  BEST_KNOWN,
  NEBULAE,
  SHIPS,
  MAIN_ROUTES,
  MINOR_ROUTES,
  ERAS,
  DEFAULT_ERA,
  LOOKS,
  CUSTOM_LOOKS,
  TERRAIN,
};

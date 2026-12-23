/* Quién controla cada planeta en cada era. */
import { ERAS } from '../data/index.js';
import { places } from './places.js';
import { state } from '../state.js';

export const ERA_KEYS = Object.keys(ERAS);

/* owner[era][id] = clave del bando (a, b, c…; "n" si es neutral) */
const owner = {};
for (const era of ERA_KEYS) {
  owner[era] = {};
  for (const p of places) owner[era][p.id] = 'n';
  for (const [faction, ids] of Object.entries(ERAS[era].members))
    for (const id of ids.split(' ')) owner[era][id] = faction;
}

/* Bando de un lugar en la era actual. Los sistemas menores no tienen ("x"): el mapa oficial no lo indica */
export const factionKey = (p) => (p.canon ? owner[state.era][p.id] : 'x');

/* { name, color } del bando que controla el lugar en una era */
export const factionOf = (p, era = state.era) => ERAS[era].factions[owner[era][p.id]];

/* Alderaan, destruido: en la Nueva República solo quedan escombros */
export const isRubble = (p) => p.id === 'alderaan' && state.era === 'nueva';

/* Si el lugar se ve con la era y las capas actuales */
export const isShown = (p) => (p.isNebula ? state.layers.nebulae : !p.isShip || p.era === state.era);

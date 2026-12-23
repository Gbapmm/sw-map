/* Columna de filtros (capas del mapa) y leyenda.
   Los interruptores son independientes. La leyenda va con el control político. Con control y regiones
   a la vez, el fondo indica la región y cada planeta, su bando. */
import { REGIONS, ERAS } from '../data/index.js';
import { places } from '../world/places.js';
import { factionKey, factionOf } from '../world/factions.js';
import { state } from '../state.js';
import { t as tr } from '../i18n/index.js';
import { switchLanguage } from './language.js';
import { $ } from '../util.js';
import { updateUI } from './update.js';

/* Color de cada lugar según las capas, y estado de los botones y la leyenda */
export function applyLayers() {
  const { layers } = state;
  for (const p of places) {
    if (p.isShip) {
      p.factionColor = p.tint = ERAS[p.era].factions[p.faction].color;
      continue;
    }
    if (p.isNebula) {
      p.factionColor = p.tint = null;
      continue;
    }
    const key = factionKey(p);
    p.factionColor = layers.control && key !== 'x' && key !== 'n' ? factionOf(p).color : null;
    p.tint = p.factionColor || (layers.region ? REGIONS[p.region].color : null);
  }

  for (const k in layers) if (k !== 'rail') $('m-' + k).setAttribute('aria-pressed', layers[k]);
  $('rail').classList.toggle('shut', !layers.rail);
  $('m-rail').setAttribute('aria-expanded', layers.rail);
  $('m-rail').setAttribute('aria-label', layers.rail ? tr('hideFilters') : tr('showFilters'));

  $('leg').hidden = !layers.control;
  const factions = ERAS[state.era].factions;
  /* El bando extra (d) no va en la leyenda: es un solo sistema y su ficha ya lo explica */
  const items = [factions.a, factions.b, factions.c].map((f) => [f.name, f.tiny, f.color]);
  items.push([tr('neutral'), tr('neutral'), 'linear-gradient(120deg,#e6c9a0,#9fc7a8 50%,#9fb8e0)']);
  $('leg').innerHTML =
    `<ul aria-label="${tr('factions')}">` +
    items
      .map(
        ([name, tiny, color]) =>
          `<li><i style="background:${color}"></i><span class="t-full">${name}</span><span class="t-tiny">${tiny}</span></li>`,
      )
      .join('') +
    '</ul>';
}

/* Panel de ajustes (zoom e idioma): el engranaje lo abre y lo cierra. Se queda abierto mientras se usa el mapa */
function setSettingsOpen(open) {
  $('settings').hidden = !open;
  $('m-settings').setAttribute('aria-expanded', open);
}

/* Botones de la columna: data-v es la capa que encienden o apagan; data-l, el idioma al que cambian */
export function initRail() {
  $('rail').onclick = (e) => {
    const button = e.target.closest('button');
    if (button?.id === 'm-settings') return setSettingsOpen($('settings').hidden);
    if (button?.dataset.l) return switchLanguage(button.dataset.l);
    if (button?.dataset.v) {
      state.layers[button.dataset.v] = !state.layers[button.dataset.v];
      updateUI();
    }
  };
}

/* Selector de era, bajo el título. */
import { ERAS } from '../data/index.js';
import { placeById } from '../world/places.js';
import { ERA_KEYS, isShown } from '../world/factions.js';
import { state } from '../state.js';
import { $ } from '../util.js';
import { leavePlace } from './navigation.js';
import { updateUI } from './update.js';

/** Botones de las eras, en el idioma activo. Llevan el rótulo completo y el abreviado; el CSS muestra uno u otro */
export function renderEras() {
  $('eras').innerHTML = ERA_KEYS.map(
    (e) =>
      `<button data-e="${e}" title="${ERAS[e].name}">` +
      `<span class="t-full">${ERAS[e].short}</span><span class="t-tiny">${ERAS[e].tiny}</span></button>`,
  ).join('');
}

export function initEras() {
  renderEras();
  $('eras').onclick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    state.era = button.dataset.e;
    /* Si lo abierto no existe en la nueva era (la nave), se cierra */
    if (state.focused && !isShown(placeById[state.focused])) leavePlace();
    updateUI();
  };
}

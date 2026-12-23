/* Pone la interfaz al día tras cualquier cambio de era, capa o selección, y lo guarda. */
import { placeById } from '../world/places.js';
import { isShown } from '../world/factions.js';
import { state, saveState } from '../state.js';
import { viewport } from '../view/camera.js';
import { updateLayout } from '../view/layout.js';
import { $ } from '../util.js';
import { cardHtml } from './card.js';
import { applyLayers } from './layers.js';

export function updateUI() {
  /* Lo seleccionado deja de estarlo si ya no se ve (otra era, capa apagada) */
  if (state.selected && !state.focused && !isShown(placeById[state.selected])) state.selected = null;

  const p = placeById[state.focused];
  $('card').hidden = $('back').hidden = !p;
  /* Con la ficha abierta se ocultan los filtros, la leyenda y el buscador */
  document.body.classList.toggle('close', !!p);
  if (p) $('facts').innerHTML = cardHtml(p);

  for (const button of $('eras').querySelectorAll('button'))
    button.setAttribute('aria-pressed', button.dataset.e === state.era);
  applyLayers();
  if (viewport.width) updateLayout();
  saveState();
}

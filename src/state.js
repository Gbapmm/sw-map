/* Estado de la aplicación que comparten varias partes: qué se ve y qué está seleccionado.
   Se guarda en el navegador (ui/panel.js) para dejar el mapa como estaba al volver. */
import { DEFAULT_ERA } from './data/index.js';

export const state = {
  /** Era elegida: clave de ERAS */
  era: DEFAULT_ERA,
  /** Lugar seleccionado (con los corchetes dorados), o null */
  selected: 'coruscant',
  /** Lugar bajo el ratón, o null */
  hovered: null,
  /** Lugar ampliado con su ficha abierta, o null */
  focused: null,
  /** Capas visibles. rail: la columna de filtros desplegada */
  layers: { control: true, region: false, routes: true, nebulae: true, grid: true, labels: true, rail: true },
};

/* ---------- Guardado en el navegador ----------
   Solo la era, la selección y las capas. Se lee al arrancar (main.js) */
const STORAGE_KEY = 'galaxia2';

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ era: state.era, sel: state.selected, ly: state.layers }));
  } catch {}
}

/* Recupera lo guardado. isValidEra / isValidPlace descartan datos de versiones anteriores que ya no existan */
export function restoreState(isValidEra, isValidPlace) {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {}
  if (!saved || !isValidEra(saved.era)) return;
  state.era = saved.era;
  for (const k in state.layers) if (typeof saved.ly?.[k] === 'boolean') state.layers[k] = saved.ly[k];
  state.selected = isValidPlace(saved.sel) ? saved.sel : null;
}

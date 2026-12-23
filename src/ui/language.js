/* Cambio de idioma sin recargar la página: datos, lugares, rutas e interfaz. */
import { lang, setLang, applyDom } from '../i18n/index.js';
import { setDataLanguage } from '../data/index.js';
import { syncPlaceTexts } from '../world/places.js';
import { syncRouteNames } from '../world/routes.js';
import { renderEras } from './eras.js';
import { updateUI } from './update.js';

let switching = false;

export async function switchLanguage(l) {
  if (l === lang || switching) return;
  switching = true;
  try {
    await setDataLanguage(l);
    setLang(l);
    syncPlaceTexts();
    syncRouteNames();
    applyDom();
    renderEras();
    updateUI(); // ficha abierta, leyenda, era marcada y botones de la columna
  } finally {
    switching = false;
  }
}

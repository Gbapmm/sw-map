/* Holomapa de Star Wars: punto de entrada.

   Estructura:
   - data/     Datos del mapa (planetas, rutas, eras…). Aquí se añade o corrige contenido.
   - i18n/     Idioma de la página y textos de la interfaz; en.js traduce los datos al inglés.
   - world/    Los datos convertidos en lugares, rutas y bandos.
   - view/     Cámara, encaje en la pantalla y controles (ratón, dedos, teclado).
   - render/   Dibujo de cada fotograma: fondo, WebGL, rótulos, naves.
   - ui/       Ficha, filtros, selector de era, buscador y navegación entre lugares.
   - styles/   CSS por partes de la interfaz.
   state.js guarda lo que comparten todos: era, selección y capas. */

/* Los estilos y las tipografías se cargan desde index.html (styles/index.css), antes de pintar la página */

import { applyDom } from './i18n/index.js';
import { ERAS } from './data/index.js';
import { placeById } from './world/places.js';
import { restoreState } from './state.js';
import { viewport, stepCamera } from './view/camera.js';
import { initLayout } from './view/layout.js';
import { initInput } from './view/input.js';
import { loadBackground } from './render/background.js';
import { drawFrame, adaptQuality } from './render/frame.js';
import { initRail } from './ui/layers.js';
import { initEras } from './ui/eras.js';
import { initSearch } from './ui/search.js';
import { initNavigation, openFromHash } from './ui/navigation.js';
import { updateUI } from './ui/update.js';

applyDom();
loadBackground();
initLayout();
initRail();
initEras();
initSearch();
initNavigation();
initInput();

/* Lo que se dejó en la visita anterior y, si la URL lleva un lugar (#tatooine), ese lugar ya abierto */
restoreState(
  (era) => !!ERAS[era],
  (id) => !!placeById[id],
);
openFromHash();
updateUI();

/* Bucle de animación: mueve la cámara y dibuja */
let lastTime = 0;
function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (time - lastTime) / 1000);
  lastTime = time;
  if (!viewport.width) return;
  stepCamera(dt);
  adaptQuality(dt);
  drawFrame(time);
}
requestAnimationFrame(frame);

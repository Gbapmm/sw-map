/* Encaje del mapa en la pantalla: tamaño del lienzo, zona libre según la ficha y la cabecera,
   y posición de algunos controles que dependen de ellas. */
import { $ } from '../util.js';
import { state } from '../state.js';
import { canvas, camera, viewport, minScale, clampCamera } from './camera.js';
import { resizeWebGL } from '../render/webgl.js';

const header = document.querySelector('header');

/* Recalcula la zona libre para el mapa y el centro hacia el que se desliza la cámara */
export function updateLayout() {
  const { width: W, height: H } = viewport;
  const card = $('card');
  const cardOpen = !card.hidden;
  const headerHeight = header.offsetHeight;
  /* Pantalla ancha: la ficha va a la derecha. Estrecha: abajo */
  const cardAside = W > 760;
  const cardLeft = card.offsetLeft;
  const cardTop = H - card.offsetHeight;

  viewport.headerBottom = headerHeight - 14;
  $('rail').style.top = W <= 1000 ? viewport.headerBottom + 18 + 'px' : '';

  /* La leyenda se ajusta al ancho real de sus filas (al partirse en varias, quedaría un hueco a la derecha) */
  const legendList = $('leg').firstElementChild;
  if (legendList && state.layers.control) {
    legendList.style.width = '';
    const box = legendList.getBoundingClientRect();
    const left = Math.min(...[...legendList.children].map((e) => e.getBoundingClientRect().left));
    if (box.width) legendList.style.width = Math.ceil(box.right - left + 7) + 'px';
  }

  viewport.overlays = [$('rail'), $('leg'), $('privacy')]
    .map((e) => e.getBoundingClientRect())
    .filter((box) => box.width);

  const right = cardAside && cardOpen ? cardLeft : W;
  viewport.freeWidth = right;
  viewport.targetX = right / 2;
  if (!cardOpen) viewport.targetY = H / 2 + 50;
  else viewport.targetY = cardAside ? H / 2 + 40 : (headerHeight + cardTop) / 2 - 4;

  const radius = cardAside
    ? Math.min(cardLeft * 0.36, (H - 150) * 0.4)
    : Math.min(W * 0.36, (cardTop - headerHeight) * 0.42);
  viewport.focusRadius = Math.max(60, radius);

  /* En móvil, el botón de volver queda justo encima de la ficha */
  $('back').style.bottom = cardOpen && !cardAside ? H - cardTop + 10 + 'px' : '';
}

/* Sigue el tamaño del lienzo y de la ficha */
export function initLayout() {
  const observer = new ResizeObserver(() => {
    const first = !viewport.width;
    viewport.pixelRatio = Math.min(2, devicePixelRatio || 1);
    viewport.width = canvas.clientWidth;
    viewport.height = canvas.clientHeight;
    canvas.width = viewport.width * viewport.pixelRatio;
    canvas.height = viewport.height * viewport.pixelRatio;
    resizeWebGL(canvas.width, canvas.height);
    updateLayout();
    if (first) {
      viewport.centerX = viewport.targetX;
      viewport.centerY = viewport.targetY;
      /* En pantalla ancha se abre con la galaxia entera a la vista */
      if (viewport.width > 760 && !state.focused) Object.assign(camera, { x: 12.4, y: 11.5, scale: minScale() });
    }
    clampCamera();
  });
  observer.observe(canvas);
  observer.observe($('card'));
}

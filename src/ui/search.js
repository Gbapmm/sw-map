/* Buscador con sugerencias al escribir. Primero los nombres que empiezan por el texto, luego los que lo
   contienen; dentro de cada grupo, los más conocidos. Sin distinguir tildes ni mayúsculas. */
import { REGIONS } from '../data/index.js';
import { places } from '../world/places.js';
import { t as tr } from '../i18n/index.js';
import { $, normalize } from '../util.js';
import { enterPlace } from './navigation.js';

const MAX_SUGGESTIONS = 7;
const input = $('q');
const list = $('sug');
/** Sugerencias mostradas */
let suggestions = [];
/** Índice de la sugerencia activa (con las flechas o el ratón), o −1 */
let active = -1;

/* Lo que se muestra a la derecha de cada sugerencia */
const kindOf = (p) => (p.isNebula ? tr('nebula') : p.isShip ? p.shipClass : REGIONS[p.region].name);

/* Resalta la parte buscada. Los nombres no llevan letras que cambien de longitud al normalizar,
   así que la posición del texto normalizado coincide con la del original */
function highlight(name, query) {
  const i = normalize(name).indexOf(query);
  if (i < 0) return name;
  return name.slice(0, i) + '<mark>' + name.slice(i, i + query.length) + '</mark>' + name.slice(i + query.length);
}

function search() {
  const query = normalize(input.value);
  active = -1;
  if (!query) {
    suggestions = [];
    return render(query);
  }
  const starts = [];
  const contains = [];
  for (const p of places) {
    const name = normalize(p.name);
    if (name.startsWith(query)) starts.push(p);
    else if (name.includes(query)) contains.push(p);
  }
  const byRank = (a, b) => b.rank - a.rank;
  suggestions = [...starts.sort(byRank), ...contains.sort(byRank)].slice(0, MAX_SUGGESTIONS);
  if (suggestions.length) active = 0;
  render(query);
}

/* Muestra la lista (o la cierra si la búsqueda está vacía) */
function render(query) {
  const open = !!query;
  list.hidden = !open;
  input.setAttribute('aria-expanded', open);
  if (!open) return input.removeAttribute('aria-activedescendant');
  list.innerHTML = suggestions.length
    ? suggestions
        .map(
          (p, i) =>
            `<li id="sg${i}" role="option" data-i="${i}" aria-selected="${i === active}">` +
            `<span class="n">${highlight(p.name, query)}</span><span class="r">${kindOf(p)}</span></li>`,
        )
        .join('')
    : '<li class="none" role="option" aria-disabled="true">' + tr('notFound') + '</li>';
  if (active >= 0) {
    input.setAttribute('aria-activedescendant', 'sg' + active);
    $('sg' + active).scrollIntoView({ block: 'nearest' });
  } else input.removeAttribute('aria-activedescendant');
}

function clear() {
  suggestions = [];
  input.value = '';
  render('');
}

function choose(p) {
  clear();
  input.blur();
  enterPlace(p.id);
}

export function initSearch() {
  input.oninput = search;
  input.onfocus = () => {
    if (input.value) search();
  };
  input.onblur = () => render('');
  input.onkeydown = (e) => {
    const n = suggestions.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!n) return;
      e.preventDefault();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      render(normalize(input.value));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (suggestions[active]) choose(suggestions[active]);
    } else if (e.key === 'Escape') {
      /* Primero vacía el buscador; si ya estaba cerrado, sale de él. No llega a cerrar la ficha */
      e.stopPropagation();
      if (!list.hidden) clear();
      else input.blur();
    }
  };
  /* pointerdown en lugar de click: así el campo no pierde el foco antes de elegir */
  list.onpointerdown = (e) => {
    const item = e.target.closest('li[data-i]');
    e.preventDefault();
    if (item) choose(suggestions[+item.dataset.i]);
  };
  list.onpointermove = (e) => {
    const item = e.target.closest('li[data-i]');
    if (!item || +item.dataset.i === active) return;
    active = +item.dataset.i;
    for (const li of list.querySelectorAll('li')) li.setAttribute('aria-selected', li === item);
    input.setAttribute('aria-activedescendant', item.id);
  };
}

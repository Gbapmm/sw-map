/* Ficha de un lugar: nombre, región, casilla, tipo, texto y enlace a Wookieepedia. */
import { REGIONS, ERAS, LOOKS } from '../data/index.js';
import { t as tr } from '../i18n/index.js';
import { describe } from './describe.js';

/* Páginas de Wookieepedia cuyo título no coincide con el nombre */
const WIKI_TITLES = { yavin: 'Yavin_4', endor: 'Endor' };

function wikiUrl(p) {
  const base = 'https://starwars.fandom.com/wiki/';
  if (p.wiki === '?') return base + 'Special:Search?query=' + encodeURIComponent(p.name);
  if (p.isShip || p.isNebula) return base + p.wiki;
  const title = (p.wiki || WIKI_TITLES[p.id] || p.name).replace(/’/g, "'");
  return base + encodeURIComponent(title.replace(/ /g, '_'));
}

/* HTML del contenido de la ficha */
export function cardHtml(p) {
  let meta = '';
  if (p.isShip) meta = p.shipClass + '<br>' + ERAS[p.era].factions[p.faction].name + '</p>';
  let kind = '';
  if (p.isNebula) kind = '<br>' + tr('nebula');
  else if (p.canon || p.terrain || p.customLook) kind = '<br>' + LOOKS[p.look].name;
  let note = '';
  if (p.isNebula) note = `<p class="src">${tr('nebulaNote')}</p>`;
  return (
    `<h2>${p.name}</h2>` +
    `<p class="meta">${meta}<span ${p.isShip ? 'hidden' : ''}>${REGIONS[p.region].name}, ` +
    `<span class="grid">${tr('gridSquare')} ${p.gridCell}</span>${kind}</span></p>` +
    `<p id="txt">${describe(p)}</p>` +
    note +
    `<p class="mas"><a id="wk" href="${wikiUrl(p)}" target="_blank" rel="noopener">${tr('more')}</a></p>`
  );
}

import { UI } from './ui.js';
import { ROOT } from '../util.js';

/* Idioma de la página: el de la URL, /en/ o /es/. En la raíz, el último elegido; si no, inglés, salvo que
   el navegador esté en español. */
const pick = () => {
  for (const l of ['en', 'es']) if (location.href.startsWith(ROOT + l + '/')) return l;
  /* Obsoleto: ?lang= ya no se genera; solo se lee para que funcionen los enlaces antiguos */
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'es' || q === 'en') return q;
  try {
    const s = localStorage.getItem('lang');
    if (s === 'es' || s === 'en') return s;
  } catch {}
  return (navigator.languages?.[0] || navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en';
};
export let lang = pick();

/* Deja en la URL el idioma (/en/ o /es/) y el lugar abierto, sin recargar: así el enlace se puede compartir */
const showLangInUrl = () => history.replaceState(history.state, '', ROOT + lang + '/' + location.hash);
showLangInUrl();

export const t = (k) => UI[lang][k];
export let locale = lang === 'es' ? 'es-ES' : 'en-US';

/* Aplica los textos al HTML: data-t (contenido), data-t-label (aria-label), data-t-ph (placeholder) */
export const applyDom = () => {
  document.documentElement.lang = lang;
  document.title = t('title');
  document.querySelector('meta[name=description]').content = t('description');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', t(e.dataset.tLabel));
  for (const e of document.querySelectorAll('[data-t-ph]')) e.placeholder = t(e.dataset.tPh);
  const b = document.getElementById('m-lang'),
    other = lang === 'es' ? 'en' : 'es';
  b.dataset.l = other;
  b.setAttribute('aria-label', t('switchLang'));
  b.firstElementChild.textContent = lang.toUpperCase();
  b.lastElementChild.textContent = other.toUpperCase();
};

/* Cambia el idioma activo y lo recuerda. Sin recargar.
   Los datos y la interfaz los pone al día ui/language.js */
export const setLang = (l) => {
  lang = l;
  locale = l === 'es' ? 'es-ES' : 'en-US';
  try {
    localStorage.setItem('lang', l);
  } catch {}
  showLangInUrl();
};

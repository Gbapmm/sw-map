/* Idioma de la página: ?lang= en la URL, si no el último elegido; si no, inglés, salvo que el navegador esté en español. */
const pick = () => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'es' || q === 'en') return q;
  try {
    const s = localStorage.getItem('lang');
    if (s === 'es' || s === 'en') return s;
  } catch {}
  return (navigator.languages?.[0] || navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en';
};
export let lang = pick();

/* Textos de la interfaz. Los de los datos (planetas, regiones, eras…) van en data/ y en en.js */
const UI = {
  es: {
    title: 'Holomapa de Star Wars',
    description:
      'Atlas interactivo de la galaxia de Star Wars: más de 750 planetas y sistemas, nebulosas, rutas hiperespaciales y control político en tres eras. Proyecto de fan no oficial.',
    holomap: 'Holomapa',
    mapLabel: 'Mapa de la galaxia. Flechas para desplazar, más y menos para el zoom.',
    era: 'Época',
    search: 'Buscar en el mapa',
    suggestions: 'Sugerencias',
    notFound: 'No está en el mapa',
    layers: 'Capas del mapa',
    hideFilters: 'Ocultar filtros',
    showFilters: 'Mostrar filtros',
    control: 'Control político y leyenda',
    regions: 'Regiones',
    routes: 'Rutas hiperespaciales y comerciales',
    nebulae: 'Nebulosas',
    grid: 'Cuadrícula',
    labels: 'Nombres de los planetas',
    settings: 'Ajustes',
    legend: 'Leyenda',
    factions: 'Facciones',
    neutral: 'Neutral',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    back: 'Volver a la galaxia',
    backShort: 'Volver',
    backRest: ' a la galaxia',
    card: 'Ficha',
    tapAgain: 'Toca de nuevo para acercarte',
    lightYears: 'años luz',
    gridSquare: 'cuadrícula',
    nebula: 'Nebulosa',
    nebulaNote: 'Aspecto orientativo; posición aproximada dentro de su cuadrícula.',
    more: 'Ver más',
    switchLang: 'Ver en inglés',
    privacy: 'Sin cookies ni seguimiento',
  },
  en: {
    title: 'Star Wars Holomap',
    description:
      'Interactive atlas of the Star Wars galaxy: over 750 planets and systems, nebulae, hyperspace routes and political control across three eras. Unofficial fan project.',
    holomap: 'Holomap',
    mapLabel: 'Map of the galaxy. Arrow keys to pan, plus and minus to zoom.',
    era: 'Era',
    search: 'Search the map',
    suggestions: 'Suggestions',
    notFound: 'Not on the map',
    layers: 'Map layers',
    hideFilters: 'Hide filters',
    showFilters: 'Show filters',
    control: 'Political control and legend',
    regions: 'Regions',
    routes: 'Hyperspace and trade routes',
    nebulae: 'Nebulae',
    grid: 'Grid',
    labels: 'Planet names',
    settings: 'Settings',
    legend: 'Legend',
    factions: 'Factions',
    neutral: 'Neutral',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    back: 'Back to the galaxy',
    backShort: 'Back',
    backRest: ' to the galaxy',
    card: 'Details',
    tapAgain: 'Tap again to zoom in',
    lightYears: 'light-years',
    gridSquare: 'grid',
    nebula: 'Nebula',
    nebulaNote: 'Approximate look; rough position within its grid square.',
    more: 'Read more',
    switchLang: 'View in Spanish',
    privacy: 'No cookies or tracking',
  },
};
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

/* Cambia el idioma activo y lo recuerda. Sin recargar: en la URL queda ?lang=, así el enlace se puede compartir.
   Los datos y la interfaz los pone al día ui/language.js */
export const setLang = (l) => {
  lang = l;
  locale = l === 'es' ? 'es-ES' : 'en-US';
  try {
    localStorage.setItem('lang', l);
  } catch {}
  const u = new URL(location.href);
  u.searchParams.set('lang', l);
  history.replaceState(history.state, '', u.href);
};

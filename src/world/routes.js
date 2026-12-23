/* Rutas hiperespaciales como curvas suaves que pasan por sus planetas. */
import { MAIN_ROUTES, MINOR_ROUTES } from '../data/index.js';
import { placeById } from './places.js';

/* Curva de Catmull-Rom (en tramos de Bézier) por los planetas de la lista. Devuelve [x0, y0, x1, y1, …] en coordenadas del mapa */
function curveThrough(ids) {
  const stops = ids.map((id) => placeById[id]);
  const points = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const before = stops[i - 1] || stops[i];
    const from = stops[i];
    const to = stops[i + 1];
    const after = stops[i + 2] || to;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    /* Tangente en un punto: la dirección del anterior al siguiente, escalada al tramo */
    const tangent = (a, b) => {
      const m = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return [((b.x - a.x) / m) * length * 0.3, ((b.y - a.y) / m) * length * 0.3];
    };
    const [t1x, t1y] = tangent(before, to);
    const [t2x, t2y] = tangent(from, after);
    for (let k = 0; k < 8; k++) {
      const t = k / 8;
      const s = 1 - t;
      points.push(
        s * s * s * from.x + 3 * s * s * t * (from.x + t1x) + 3 * s * t * t * (to.x - t2x) + t * t * t * to.x,
        s * s * s * from.y + 3 * s * s * t * (from.y + t1y) + 3 * s * t * t * (to.y - t2y) + t * t * t * to.y,
      );
    }
  }
  points.push(stops.at(-1).x, stops.at(-1).y);
  return points;
}

/* Rutas principales: con nombre. labelAt, labelSide, tag y alpha guardan dónde se rotuló el nombre en el último fotograma */
export const mainRoutes = MAIN_ROUTES.map(({ name, stops }, i) => ({
  name,
  key: i + 1,
  stops: stops.split(' '),
  points: curveThrough(stops.split(' ')),
  labelAt: null,
  alpha: 0,
}));

/* Rutas secundarias: solo el trazado */
export const minorRoutes = MINOR_ROUTES.map((stops) => curveThrough(stops.split(' ')));

/** Copia a las rutas su nombre en el idioma activo */
export function syncRouteNames() {
  mainRoutes.forEach((route, i) => (route.name = MAIN_ROUTES[i].name));
}

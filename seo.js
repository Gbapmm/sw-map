/* Plugin de Vite para los buscadores. A partir de index.html genera el HTML de cada idioma con sus textos
   ya puestos (/en/ y /es/), los enlaza entre sí y crea el sitemap. La raíz es la página en inglés, que al cargar
   pasa al idioma del visitante (i18n/index.js); para los buscadores, su dirección principal es /en/. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { UI } from './src/i18n/ui.js';

const SITE = 'https://holomap.gbapmm.com/';
const PAGES = { en: SITE + 'en/', es: SITE + 'es/' };
const ALTERNATES = [...Object.entries(PAGES), ['x-default', PAGES.en]];

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/* Sustituye algo que tiene que estar en el HTML: si no está, el build falla en vez de publicar una página a medias */
function replace(html, pattern, by) {
  if (!html.match(pattern)) throw new Error(`seo.js: no encuentro ${pattern} en index.html`);
  return html.replace(pattern, by);
}

/* Datos estructurados: qué es la página, para los buscadores */
const structuredData = (lang) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: UI.en.shareTitle, alternateName: UI.es.shareTitle, url: SITE },
    {
      '@type': 'WebApplication',
      name: UI[lang].shareTitle,
      description: UI[lang].description,
      url: PAGES[lang],
      image: SITE + 'og.jpg',
      inLanguage: lang,
      applicationCategory: 'EntertainmentApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    },
  ],
});

function localize(html, lang) {
  const text = (key) => {
    if (!UI[lang][key]) throw new Error(`seo.js: falta el texto «${key}» en ${lang}`);
    return escape(UI[lang][key]);
  };
  const meta = (name, value) => {
    const pattern = new RegExp(`(<meta\\s+(?:name|property)="${name}"\\s+content=")[^"]*`);
    html = replace(html, pattern, (_, start) => start + value);
  };

  html = replace(html, /<html lang="[^"]*"/, `<html lang="${lang}"`);
  html = replace(html, /<title>[^<]*/, '<title>' + text('title'));
  html = replace(html, /(<link rel="canonical" href=")[^"]*/, (_, start) => start + PAGES[lang]);
  meta('description', text('description'));
  meta('og:url', PAGES[lang]);
  for (const network of ['og', 'twitter']) {
    meta(network + ':title', text('shareTitle'));
    meta(network + ':description', text('shareDescription'));
    meta(network + ':image:alt', text('shareImageAlt'));
  }

  /* Los mismos atributos que rellena applyDom (i18n/index.js) al cargar */
  html = html.replace(/(<[^>]*\sdata-t="(\w+)"[^>]*>)[^<]*/g, (_, tag, key) => tag + text(key));
  html = html.replace(/<[^>]*\sdata-t-(?:label|ph)="[^>]*>/g, (tag) =>
    tag
      .replace(/(\saria-label=")[^"]*/, (all, start) => {
        const key = tag.match(/\sdata-t-label="(\w+)"/)?.[1];
        return key ? start + text(key) : all;
      })
      .replace(/(\splaceholder=")[^"]*/, (all, start) => {
        const key = tag.match(/\sdata-t-ph="(\w+)"/)?.[1];
        return key ? start + text(key) : all;
      }),
  );

  const head = [
    ...ALTERNATES.map(([l, url]) => `<link rel="alternate" hreflang="${l}" href="${url}" />`),
    `<script type="application/ld+json">${JSON.stringify(structuredData(lang)).replace(/</g, '\\u003c')}</script>`,
  ];
  return replace(html, '</head>', () => head.map((line) => `  ${line}\n  `).join('') + '</head>');
}

/* Las páginas de cada idioma están una carpeta más abajo: sus archivos y la raíz de la web (ROOT en util.js), también */
const moveDown = (html) => html.replace('<html ', '<html data-root="../" ').replace(/(\s(?:src|href)=")\.\//g, '$1../');

const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.values(PAGES)
  .map(
    (url) => `  <url>
    <loc>${url}</loc>
${ALTERNATES.map(([l, href]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${href}" />`).join('\n')}
  </url>`,
  )
  .join('\n')}
</urlset>
`;

/* En local, una dirección que no existe da la 404, como en la web. Va detrás de los middlewares de Vite que sirven archivos */
const notFound = (server) => () => {
  server.middlewares.use(async (req, res, next) => {
    /* Si la página existe, Vite ya ha cambiado la dirección por la de su .html */
    if (/\.html(\?|$)/.test(req.url)) return next();
    try {
      const html = await readFile(join(server.config.publicDir, '404.html'));
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/html');
      res.end(html);
    } catch (error) {
      next(error);
    }
  });
};

export default function seo() {
  let outDir;
  return {
    name: 'holomap-seo',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    /* npm run dev: /en/ y /es/ sirven el mismo index.html en su idioma */
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const lang = req.url.match(/^\/(en|es)\/(index\.html)?(\?|$)/)?.[1];
        if (!lang) return next();
        try {
          const source = await readFile(join(server.config.root, 'index.html'), 'utf8');
          const html = moveDown(localize(source, lang));
          res.setHeader('Content-Type', 'text/html');
          res.end(await server.transformIndexHtml(`/${lang}/index.html`, html));
        } catch (error) {
          next(error);
        }
      });
      return notFound(server);
    },
    configurePreviewServer: notFound,
    async writeBundle() {
      const file = join(outDir, 'index.html');
      const html = await readFile(file, 'utf8');
      await Promise.all([
        writeFile(file, localize(html, 'en')),
        ...Object.keys(PAGES).map(async (lang) => {
          await mkdir(join(outDir, lang), { recursive: true });
          await writeFile(join(outDir, lang, 'index.html'), moveDown(localize(html, lang)));
        }),
        writeFile(join(outDir, 'sitemap.xml'), sitemap()),
      ]);
    },
  };
}

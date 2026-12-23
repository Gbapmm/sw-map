import { defineConfig } from 'vite';
import seo from './seo.js';

// appType 'mpa': en local, una dirección desconocida no devuelve la portada (ver notFound en seo.js).
// Rutas relativas: el build funciona servido desde cualquier carpeta o subdominio.
export default defineConfig({ base: './', appType: 'mpa', plugins: [seo()] });

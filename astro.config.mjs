import { defineConfig } from 'astro/config';

// Project site on GitHub Pages: https://stasmakarov.github.io/green-latam-digest/
export default defineConfig({
  site: 'https://stasmakarov.github.io',
  base: '/green-latam-digest/',
  trailingSlash: 'always',
  build: { format: 'directory' },
});

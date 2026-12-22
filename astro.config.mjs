import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://edupizzol.github.io',
  output: 'static',
  // Mantém as URLs antigas (projetos/mcti.html) e gera en/index.html.
  build: { format: 'preserve' },
  devToolbar: { enabled: false },
});

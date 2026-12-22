// Gera as imagens estáticas do voo (public/assets/voo) a partir da própria cena.
// Uso: npm run build && npm run preview &  →  npm run posters [ids...]
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.BASE ?? 'http://127.0.0.1:4321', saida = process.env.SAIDA ?? 'public/assets/voo';
const pedidos = process.argv.slice(2);
await mkdir(saida, { recursive: true });
const nav = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/usr/bin/chromium', args: ['--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await nav.newPage({ viewport: { width: 1600, height: 900 } });
pg.on('pageerror', (e) => console.error('erro:', e.message));
pg.on('console', (m) => m.type() === 'error' && console.error('console:', m.text().slice(0, 600)));
await pg.goto(`${base}/?foto`);
await pg.waitForFunction(() => window.voo, null, { timeout: 30000 });
console.log(await pg.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
for (const id of await pg.evaluate(() => window.voo.trechos.map((t) => t.id))) {
  if (pedidos.length && !pedidos.includes(id)) continue;
  const dados = await pg.evaluate((id) => {
    const t = window.voo.trechos.find((x) => x.id === id);
    window.voo.foto(id === 'eixo' ? 0 : t.y);
    return window.voo.canvas.toDataURL('image/webp', 0.8);
  }, id);
  await writeFile(`${saida}/${id}.webp`, Buffer.from(dados.split(',')[1], 'base64'));
}
await nav.close();

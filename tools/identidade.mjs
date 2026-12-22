// Regera og.png, favicon-32.png e apple-touch-icon.png a partir da cena e do favicon.svg.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const base = process.env.BASE ?? 'http://127.0.0.1:4321', img = 'public/assets/img';
const nav = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/usr/bin/chromium', args: ['--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await pg.goto(`${base}/?foto`);
await pg.waitForFunction(() => window.voo);
await pg.addStyleTag({ content: '.topo,.voo,.lede,.role,.heroi-acoes{display:none!important}.heroi{min-height:0;height:630px;padding-top:56px}.heroi h1{font-size:128px}.heroi-pe{padding-block:20px!important;font-size:24px;grid-template-columns:1fr}#ceu{transition:none!important;opacity:1}' });
await pg.evaluate(() => window.voo.foto(0));
await pg.screenshot({ path: `${img}/og.png` });
const svg = await readFile(`${img}/favicon.svg`, 'utf8');
for (const [n, t] of [['favicon-32', 32], ['apple-touch-icon', 180]]) {
  await pg.setViewportSize({ width: t, height: t });
  await pg.setContent(`<style>*{margin:0}svg{display:block;width:${t}px;height:${t}px}</style>${svg}`);
  await pg.screenshot({ path: `${img}/${n}.png` });
}
await nav.close();

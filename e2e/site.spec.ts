import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const slugs = ['mcti', 'pmi-krilltech', 'civicwater-sentinel', 'humanobill', 'lina-responde', 'spendproof', 'counterspec', 'dark-factory', 'skillgap'];
const paginas = ['/', '/en/', '/404.html', ...[...slugs, 'artigos'].map((s) => `/projetos/${s}.html`), ...[...slugs, 'papers'].map((s) => `/en/projects/${s}.html`)];
const voando = async (p: Page) => { await p.waitForFunction(() => (window as any).__voo?.trechos.length, null, { timeout: 20000 }); };
const lado = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const url of paginas) {
  test(`${url}: axe, largura, metadados e links internos (sem movimento)`, async ({ browser, request }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); const erros: string[] = [];
    p.on('console', (m) => m.type() === 'error' && erros.push(m.text())); p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(url);
    expect(await p.locator('#ceu').count()).toBe(0);
    await expect(p.locator('h1')).toHaveCount(1);
    await expect(p.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/);
    const { violations } = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
    const hrefs = await p.$$eval('a[href]', (as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).href).filter((h) => h.startsWith(location.origin)))]);
    for (const h of hrefs) {
      const u = new URL(h); const r = await request.get(u.origin + u.pathname); expect(r.status(), h).toBe(200);
      if (u.hash && u.pathname.match(/\/$|html$/)) expect(await r.text(), h).toContain(`id="${u.hash.slice(1)}"`);
    }
    for (const w of [320, 390, 768, 1440, 1920]) { await p.setViewportSize({ width: w, height: 800 }); await expect.poll(() => lado(p), { message: `${w}px`, timeout: 2000 }).toBeLessThanOrEqual(0); }
    expect(erros).toEqual([]);
    await ctx.close();
  });
}

test('sem JavaScript todo o conteúdo aparece, com as imagens do voo', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false }); const p = await ctx.newPage(); await p.goto('/');
  for (const t of ['Eduardo Jesus', 'Instituto de Pesquisas Eldorado', 'HumanoBill', 'Lina Responde', 'SpendProof', 'CounterSpec', 'ChatBoys', 'SkillGap', 'CivicWater Sentinel', 'Inteligência de Crédito']) await expect(p.locator('main').getByText(t).first()).toBeVisible();
  await expect(p.locator('.quadro img').first()).toBeVisible();
  await ctx.close();
});

for (const [w, h] of [[1440, 900], [390, 844], [320, 640]] as const) {
  test(`voo em ${w}×${h}: placas inteiras na tela, sem rolagem lateral e sem erros`, async ({ page: p }) => {
    test.setTimeout(60000);
    const erros: string[] = []; p.on('console', (m) => m.type() === 'error' && erros.push(m.text())); p.on('pageerror', (e) => erros.push(e.message));
    await p.setViewportSize({ width: w, height: h }); await p.goto('/'); await voando(p); await p.waitForTimeout(400);
    expect(await lado(p)).toBeLessThanOrEqual(0);
    const fora = await p.evaluate(async () => {
      const ruins: string[] = [];
      for (const t of (window as any).__voo.trechos) {
        scrollTo(0, t.y); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const c = document.querySelector(`[data-parada="${t.id}"]`)!; const placa = c.querySelector(':scope > .placa');
        if (!placa) continue; const b = placa.getBoundingClientRect();
        if (c.classList.contains('presa') ? b.top < 56 || b.bottom > document.querySelector('.voo')!.getBoundingClientRect().top : b.bottom < 100 || b.top > innerHeight - 100) ruins.push(`${t.id} ${b.top}..${b.bottom}`);
      }
      return ruins;
    });
    expect(fora).toEqual([]); expect(erros).toEqual([]);
  });
}

test('a versão em inglês não tem texto em português e o idioma troca na mesma parada', async ({ page: p, request }) => {
  for (const url of paginas.filter((u) => u.startsWith('/en/'))) {
    const h = await (await request.get(url)).text(); expect(h).toContain('<html lang="en">'); expect(h).toContain('hreflang="pt-BR"');
    expect(h.replace(/<(style|script)[\s\S]*?<\/\1>/g, '').match(/\b(não|Repositório|Voltar|Próximo|Ver detalhes|equipe|pessoas|Condição|dados)\b/g), url).toBeNull();
  }
  await p.setViewportSize({ width: 1440, height: 900 }); await p.goto('/#lina-responde'); await voando(p);
  await p.locator('.idioma').click(); await expect(p).toHaveURL(/\/en\/#p-lina$/); await voando(p);
  await expect(p.locator('#t-lina-responde')).toBeInViewport(); await expect(p.locator('#lina-responde')).toContainText('See details');
});

test('teclado, menu e âncoras funcionam com o voo ligado', async ({ page: p }) => {
  await p.setViewportSize({ width: 1440, height: 900 }); await p.goto('/'); await voando(p);
  await p.keyboard.press('Tab'); await expect(p.locator('.pular')).toBeFocused();
  await p.locator('.menu a[href="#pesquisa"]').click();
  await expect(p.locator('#t-pesquisa')).toBeInViewport({ timeout: 9000 }); await expect(p).toHaveURL(/#pesquisa$/);
  await p.goto('/'); await voando(p);
  for (const n of ['Destaques', 'Estágios', 'MCTI', 'Instituto Eldorado', 'Hackathons']) { await p.locator('.voo .proximo').click(); await expect(p.locator('.voo strong')).toHaveText(n); await expect(p.locator('html')).not.toHaveClass(/saltando/); }
  await p.keyboard.press('ArrowLeft'); await expect(p.locator('.voo strong')).toHaveText('Instituto Eldorado');
  await expect(p.getByText('Instituto de Pesquisas Eldorado')).toBeInViewport();
  await p.goto('/projetos/mcti.html'); await p.goto('/#lina-responde'); await voando(p);
  await expect(p.locator('#t-lina-responde')).toBeInViewport();
  await p.locator('#lina-responde a', { hasText: 'Ver detalhes' }).click();
  await expect(p).toHaveURL(/lina-responde\.html$/); await expect(p.locator('.passagem')).toHaveCount(0, { timeout: 5000 });
  await p.goBack(); await expect(p.locator('.passagem')).toHaveCount(0);
});
